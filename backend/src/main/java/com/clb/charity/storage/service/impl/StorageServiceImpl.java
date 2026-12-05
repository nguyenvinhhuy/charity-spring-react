package com.clb.charity.storage.service.impl;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.clb.charity.common.config.AppProperties;
import com.clb.charity.common.exception.InvalidFileException;
import com.clb.charity.common.exception.StorageException;
import com.clb.charity.common.exception.TooManyRequestsException;
import com.clb.charity.common.ratelimit.SlidingWindowRateLimiter;
import com.clb.charity.storage.dto.response.UploadDocumentResponse;
import com.clb.charity.storage.service.StorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Stores uploaded images and PDF documents in Cloudinary and returns the CDN-backed public URL. */
@Service
@Slf4j
@RequiredArgsConstructor
public class StorageServiceImpl implements StorageService {

    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024; // 5 MB
    private static final long MAX_DOCUMENT_SIZE_BYTES = 10L * 1024 * 1024; // 10 MB (Cloudinary free raw limit)
    private static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private static final String PDF_CONTENT_TYPE = "application/pdf";
    private static final byte[] PDF_MAGIC = {'%', 'P', 'D', 'F'};
    private static final String PDF_EXTENSION = ".pdf";
    private static final String DEFAULT_DOCUMENT_NAME = "document.pdf";
    private static final int MAX_ORIGINAL_NAME_LENGTH = 255;

    private static final int UPLOAD_MAX_PER_MEMBER = 20;
    // Staff post whole photo albums (tens of images each), so they get a much higher hourly budget.
    private static final int UPLOAD_MAX_PER_STAFF = 200;
    private static final int DOCUMENT_MAX_PER_MEMBER = 30;
    private static final Duration UPLOAD_WINDOW = Duration.ofHours(1);

    static final String RESOURCE_TYPE_IMAGE = "image";
    static final String RESOURCE_TYPE_RAW = "raw";
    private static final String RAW_UPLOAD_SEGMENT = "/raw/upload/";
    private static final String UPLOAD_SEGMENT = "/upload/";
    private static final Pattern VERSION_SEGMENT = Pattern.compile("(?:^|/)v\\d+/");

    private final Cloudinary cloudinary;
    private final AppProperties appProperties;
    private final SlidingWindowRateLimiter rateLimiter;

    @Override
    public String upload(MultipartFile file, Long memberId, boolean staff) {
        String limiterId = staff ? "upload-staff" : "upload";
        int maxCount = staff ? UPLOAD_MAX_PER_STAFF : UPLOAD_MAX_PER_MEMBER;
        if (!rateLimiter.allow(limiterId, memberId.toString(), maxCount, UPLOAD_WINDOW)) {
            throw new TooManyRequestsException("Too many uploads, please try again later");
        }
        if (file == null || file.isEmpty()) {
            throw new InvalidFileException("File is empty");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new InvalidFileException("File exceeds the 5MB limit");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
            throw new InvalidFileException("Unsupported file type. Allowed: " + ALLOWED_TYPES);
        }

        try {
            Map<?, ?> result = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap(
                    "folder", appProperties.cloudinary().uploadFolder(),
                    "public_id", UUID.randomUUID().toString(),
                    "resource_type", RESOURCE_TYPE_IMAGE,
                    "overwrite", false));
            return (String) result.get("secure_url");
        } catch (Exception ex) {
            throw new StorageException("Failed to upload file: " + ex.getMessage());
        }
    }

    @Override
    public UploadDocumentResponse uploadDocument(MultipartFile file, Long memberId) {
        if (!rateLimiter.allow("upload-document", memberId.toString(), DOCUMENT_MAX_PER_MEMBER, UPLOAD_WINDOW)) {
            throw new TooManyRequestsException("Too many uploads, please try again later");
        }
        if (file == null || file.isEmpty()) {
            throw new InvalidFileException("File is empty");
        }
        if (file.getSize() > MAX_DOCUMENT_SIZE_BYTES) {
            throw new InvalidFileException("File exceeds the 10MB limit");
        }
        if (!PDF_CONTENT_TYPE.equals(file.getContentType())) {
            throw new InvalidFileException("Unsupported file type. Allowed: " + PDF_CONTENT_TYPE);
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new StorageException("Failed to read uploaded file: " + ex.getMessage());
        }
        if (!hasPdfMagicBytes(bytes)) {
            throw new InvalidFileException("File content is not a valid PDF");
        }

        try {
            Map<?, ?> result = cloudinary.uploader().upload(bytes, ObjectUtils.asMap(
                    "folder", appProperties.cloudinary().uploadFolder(),
                    "public_id", UUID.randomUUID() + PDF_EXTENSION,
                    "resource_type", RESOURCE_TYPE_RAW,
                    "overwrite", false));
            return new UploadDocumentResponse(
                    (String) result.get("secure_url"), file.getSize(), sanitizeOriginalName(file.getOriginalFilename()));
        } catch (Exception ex) {
            throw new StorageException("Failed to upload file: " + ex.getMessage());
        }
    }

    @Override
    public void deleteByUrl(String secureUrl) {
        String publicId = extractPublicId(secureUrl);
        if (publicId == null) {
            return;
        }
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            destroy(publicId, secureUrl);
            return;
        }
        // Deleting before commit would leave the row pointing at a missing file if the transaction rolls back.
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            /**
             * Deletes the asset once the transaction that dropped its reference has committed.
             */
            @Override
            public void afterCommit() {
                destroy(publicId, secureUrl);
            }
        });
    }

    /**
     * Destroys one Cloudinary asset, logging instead of throwing on failure.
     *
     * @param publicId the asset's Cloudinary public id
     * @param secureUrl the asset's delivery URL, used to pick its resource type
     */
    private void destroy(String publicId, String secureUrl) {
        try {
            cloudinary.uploader().destroy(publicId, ObjectUtils.asMap("resource_type", resourceTypeOf(secureUrl)));
        } catch (Exception ex) {
            log.warn("Failed to delete Cloudinary asset {}: {}", publicId, ex.getMessage());
        }
    }

    /**
     * Reports whether the bytes start with the PDF signature {@code %PDF}.
     *
     * @param bytes the uploaded file content
     * @return true if the signature matches
     */
    private static boolean hasPdfMagicBytes(byte[] bytes) {
        if (bytes.length < PDF_MAGIC.length) {
            return false;
        }
        for (int i = 0; i < PDF_MAGIC.length; i++) {
            if (bytes[i] != PDF_MAGIC[i]) {
                return false;
            }
        }
        return true;
    }

    /**
     * Strips any path, control characters and excess length from a client-supplied file name.
     *
     * @param originalName the raw multipart file name, possibly null
     * @return a safe display name, falling back to a default when nothing usable remains
     */
    private static String sanitizeOriginalName(String originalName) {
        if (originalName == null) {
            return DEFAULT_DOCUMENT_NAME;
        }
        int lastSeparator = Math.max(originalName.lastIndexOf('/'), originalName.lastIndexOf('\\'));
        String name = originalName.substring(lastSeparator + 1).replaceAll("\\p{Cntrl}", "").strip();
        if (name.isEmpty()) {
            return DEFAULT_DOCUMENT_NAME;
        }
        return name.length() > MAX_ORIGINAL_NAME_LENGTH ? name.substring(0, MAX_ORIGINAL_NAME_LENGTH) : name;
    }

    /**
     * Tells whether a Cloudinary URL points at a raw asset (e.g. a PDF) or an image.
     *
     * @param secureUrl a Cloudinary delivery URL
     * @return the Cloudinary resource type, {@code raw} or {@code image}
     */
    static String resourceTypeOf(String secureUrl) {
        return secureUrl != null && secureUrl.contains(RAW_UPLOAD_SEGMENT) ? RESOURCE_TYPE_RAW : RESOURCE_TYPE_IMAGE;
    }

    /**
     * Extracts the Cloudinary public id from a delivery URL (extension kept for raw assets, dropped for images).
     *
     * @param secureUrl a Cloudinary delivery URL, or null/blank
     * @return the public id, or null when the URL is blank or not a Cloudinary upload URL
     */
    static @Nullable String extractPublicId(@Nullable String secureUrl) {
        // Package-visible (not private) so MediaCleanupJob can reuse this same parsing.
        if (secureUrl == null || secureUrl.isBlank()) {
            return null;
        }
        int uploadIdx = secureUrl.indexOf(UPLOAD_SEGMENT);
        if (uploadIdx < 0) {
            return null;
        }
        String afterUpload = secureUrl.substring(uploadIdx + UPLOAD_SEGMENT.length());
        // Anything up to and including the "v123" version segment is a transformation/version prefix, not the id.
        Matcher versionMatcher = VERSION_SEGMENT.matcher(afterUpload);
        int slashIdx = versionMatcher.find() ? versionMatcher.end() - 1 : afterUpload.indexOf('/');
        String withoutVersion = slashIdx >= 0 ? afterUpload.substring(slashIdx + 1) : afterUpload;
        if (RESOURCE_TYPE_RAW.equals(resourceTypeOf(secureUrl))) {
            return withoutVersion;
        }
        int dotIdx = withoutVersion.lastIndexOf('.');
        return dotIdx >= 0 ? withoutVersion.substring(0, dotIdx) : withoutVersion;
    }
}

package com.clb.charity.storage.service;

import com.clb.charity.storage.dto.response.UploadDocumentResponse;
import org.springframework.web.multipart.MultipartFile;

/** Stores uploaded images and PDF documents and returns browser-reachable public URLs. */
public interface StorageService {

    /**
     * Validates and stores an uploaded image under the regular (non-staff) per-member upload limit.
     *
     * @param file the multipart image file
     * @param memberId the uploading member, used to rate-limit uploads
     * @return the public URL of the stored object
     */
    default String upload(MultipartFile file, Long memberId) {
        return upload(file, memberId, false);
    }

    /**
     * Validates and stores an uploaded image, returning its public URL.
     *
     * @param file the multipart image file
     * @param memberId the uploading member, used to rate-limit uploads
     * @param staff true for ADMIN/CONTRIBUTOR uploaders, who get a higher hourly limit so they can post albums
     * @return the public URL of the stored object
     */
    String upload(MultipartFile file, Long memberId, boolean staff);

    /**
     * Validates and stores an uploaded PDF document (magic bytes checked, max 10MB) as a Cloudinary raw asset.
     *
     * @param file the multipart PDF file
     * @param memberId the uploading member, used to rate-limit uploads
     * @return the public URL, size in bytes and sanitized original file name of the stored document
     */
    UploadDocumentResponse uploadDocument(MultipartFile file, Long memberId);

    /**
     * Deletes an uploaded image or document by its public URL, best-effort, once the current transaction commits.
     *
     * @param secureUrl the URL previously returned by {@link #upload} or {@link #uploadDocument}, or null/blank
     */
    void deleteByUrl(String secureUrl);
}

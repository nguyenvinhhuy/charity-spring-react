package com.clb.charity.storage.service.impl;

import com.clb.charity.common.config.AppProperties;
import com.cloudinary.Cloudinary;
import com.cloudinary.api.ApiResponse;
import com.cloudinary.utils.ObjectUtils;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/** Deletes Cloudinary images and raw documents that no entity references anymore. */
@Component
@Slf4j
@RequiredArgsConstructor
public class MediaCleanupJob {

    /** A (table, column) pair holding Cloudinary URLs that must never be treated as orphaned. */
    record ReferenceSource(String table, String column) {
    }

    /** Every column that references an uploaded asset; add one line here when a feature gains a media column. */
    static final List<ReferenceSource> REFERENCE_SOURCES = List.of(
            new ReferenceSource("members", "avatar_url"),
            new ReferenceSource("campaigns", "thumbnail_url"),
            new ReferenceSource("campaigns", "statement_url"),
            new ReferenceSource("campaign_images", "url"),
            new ReferenceSource("posts", "thumbnail_url"),
            new ReferenceSource("post_images", "url"),
            new ReferenceSource("post_inline_images", "url"),
            new ReferenceSource("partners", "logo_url"),
            new ReferenceSource("programs", "thumbnail_url"),
            new ReferenceSource("statements", "file_url"));

    private static final List<String> RESOURCE_TYPES = List.of(
            StorageServiceImpl.RESOURCE_TYPE_IMAGE, StorageServiceImpl.RESOURCE_TYPE_RAW);

    // Skips assets uploaded too recently, so one still mid-save isn't deleted before its URL is persisted.
    private static final Duration GRACE_PERIOD = Duration.ofHours(24);
    private static final int PAGE_SIZE = 500;

    private final Cloudinary cloudinary;
    private final AppProperties appProperties;
    private final EntityManager entityManager;

    /** Deletes the Cloudinary images and raw documents that no entity references. */
    @Scheduled(cron = "0 0 0 * * *", zone = "Asia/Ho_Chi_Minh")
    @Transactional(readOnly = true)
    void cleanupOrphanedImages() {
        AppProperties.Cloudinary config = appProperties.cloudinary();
        if (config.cloudName() == null || config.cloudName().isBlank()) {
            return; // Cloudinary not configured in this environment — nothing to clean.
        }
        Set<String> referencedPublicIds = fetchReferencedPublicIds();
        Instant cutoff = Instant.now().minus(GRACE_PERIOD);
        for (String resourceType : RESOURCE_TYPES) {
            sweepResourceType(resourceType, config.uploadFolder(), referencedPublicIds, cutoff);
        }
    }

    /**
     * Pages through all assets of one Cloudinary resource type and deletes the unreferenced, past-grace ones.
     *
     * @param resourceType the Cloudinary resource type, {@code image} or {@code raw}
     * @param uploadFolder the folder prefix under which this app stores its assets
     * @param referencedPublicIds public ids that are still referenced by some entity
     * @param cutoff assets created after this instant are always kept
     */
    private void sweepResourceType(String resourceType, String uploadFolder, Set<String> referencedPublicIds,
                                   Instant cutoff) {
        int deleted = 0;
        int kept = 0;
        String cursor = null;
        try {
            do {
                Map<String, Object> options = new HashMap<>(Map.of(
                        "type", "upload",
                        "resource_type", resourceType,
                        "prefix", uploadFolder,
                        "max_results", PAGE_SIZE));
                if (cursor != null) {
                    options.put("next_cursor", cursor);
                }
                ApiResponse response = cloudinary.api().resources(options);
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> resources = (List<Map<String, Object>>) response.get("resources");
                for (Map<String, Object> resource : resources) {
                    String publicId = (String) resource.get("public_id");
                    Instant createdAt = Instant.parse((String) resource.get("created_at"));
                    if (referencedPublicIds.contains(publicId) || createdAt.isAfter(cutoff)) {
                        kept++;
                        continue;
                    }
                    cloudinary.uploader().destroy(publicId, ObjectUtils.asMap("resource_type", resourceType));
                    deleted++;
                }
                cursor = (String) response.get("next_cursor");
            } while (cursor != null);
            log.info("Cloudinary cleanup: deleted {} orphaned {} asset(s), kept {}", deleted, resourceType, kept);
        } catch (Exception ex) {
            log.warn("Cloudinary cleanup of {} assets failed: {}", resourceType, ex.getMessage());
        }
    }

    /**
     * Collects the Cloudinary public ids of every asset still referenced from {@link #REFERENCE_SOURCES}.
     *
     * @return the referenced public ids (extension kept for raw documents, dropped for images)
     */
    private Set<String> fetchReferencedPublicIds() {
        // Native SQL, not each feature's repository, to stay by-id-only and avoid cross-feature imports.
        @SuppressWarnings("unchecked")
        List<String> urls = entityManager.createNativeQuery(buildReferencedUrlsSql()).getResultList();
        return urls.stream()
                .map(StorageServiceImpl::extractPublicId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
    }

    /**
     * Builds the UNION ALL query selecting every non-null URL from {@link #REFERENCE_SOURCES}.
     *
     * @return the native SQL text
     */
    static String buildReferencedUrlsSql() {
        return REFERENCE_SOURCES.stream()
                .map(source -> "SELECT %1$s FROM %2$s WHERE %1$s IS NOT NULL".formatted(source.column(), source.table()))
                .collect(Collectors.joining(" UNION ALL "));
    }
}

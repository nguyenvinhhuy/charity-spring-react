package com.clb.charity.storage.service.impl;

import com.clb.charity.common.config.AppProperties;
import com.cloudinary.Api;
import com.cloudinary.Cloudinary;
import com.cloudinary.Uploader;
import com.cloudinary.api.ApiResponse;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MediaCleanupJobTest {

    private static final String REFERENCED_URL = "https://res.cloudinary.com/demo/image/upload/v1/clb-media/keep-me.jpg";
    private static final String REFERENCED_PDF_URL = "https://res.cloudinary.com/demo/raw/upload/v1/clb-media/keep.pdf";

    @Mock
    private Cloudinary cloudinary;

    @Mock
    private Api api;

    @Mock
    private Uploader uploader;

    @Mock
    private AppProperties appProperties;

    @Mock
    private EntityManager entityManager;

    private MediaCleanupJob job;

    @BeforeEach
    void setUp() {
        when(appProperties.cloudinary()).thenReturn(new AppProperties.Cloudinary("demo", "key", "secret", "clb-media"));
        job = new MediaCleanupJob(cloudinary, appProperties, entityManager);
    }

    @Test
    void cleanup_deletesOnlyUnreferencedImagesPastTheGracePeriod() throws Exception {
        Query query = mock(Query.class);
        when(entityManager.createNativeQuery(anyString())).thenReturn(query);
        when(query.getResultList()).thenReturn(List.of(REFERENCED_URL));

        Map<String, Object> keep = resource("clb-media/keep-me", Instant.now().minus(Duration.ofDays(10)));
        Map<String, Object> orphanOld = resource("clb-media/orphan-old", Instant.now().minus(Duration.ofDays(2)));
        Map<String, Object> orphanRecent = resource("clb-media/orphan-recent", Instant.now().minus(Duration.ofHours(1)));

        stubResources("image", List.of(keep, orphanOld, orphanRecent));
        stubResources("raw", List.of());
        when(cloudinary.uploader()).thenReturn(uploader);

        job.cleanupOrphanedImages();

        verify(uploader).destroy(eq("clb-media/orphan-old"), argThat(options -> "image".equals(options.get("resource_type"))));
        verify(uploader, never()).destroy(eq("clb-media/keep-me"), anyMap());
        verify(uploader, never()).destroy(eq("clb-media/orphan-recent"), anyMap());
    }

    @Test
    void cleanup_alsoSweepsRawDocumentsAndKeepsReferencedPdfs() throws Exception {
        Query query = mock(Query.class);
        when(entityManager.createNativeQuery(anyString())).thenReturn(query);
        when(query.getResultList()).thenReturn(List.of(REFERENCED_PDF_URL));

        Map<String, Object> keepPdf = resource("clb-media/keep.pdf", Instant.now().minus(Duration.ofDays(10)));
        Map<String, Object> orphanPdf = resource("clb-media/orphan.pdf", Instant.now().minus(Duration.ofDays(3)));
        Map<String, Object> recentPdf = resource("clb-media/recent.pdf", Instant.now().minus(Duration.ofHours(2)));

        stubResources("image", List.of());
        stubResources("raw", List.of(keepPdf, orphanPdf, recentPdf));
        when(cloudinary.uploader()).thenReturn(uploader);

        job.cleanupOrphanedImages();

        verify(uploader).destroy(eq("clb-media/orphan.pdf"), argThat(options -> "raw".equals(options.get("resource_type"))));
        verify(uploader, never()).destroy(eq("clb-media/keep.pdf"), anyMap());
        verify(uploader, never()).destroy(eq("clb-media/recent.pdf"), anyMap());
    }

    @Test
    void cleanup_queriesEveryReferenceSourceIncludingTheNewMediaTables() {
        Query query = mock(Query.class);
        ArgumentCaptor<String> sql = ArgumentCaptor.forClass(String.class);
        when(entityManager.createNativeQuery(sql.capture())).thenReturn(query);
        when(query.getResultList()).thenReturn(List.of());
        stubResources("image", List.of());
        stubResources("raw", List.of());

        job.cleanupOrphanedImages();

        for (String expected : List.of(
                "SELECT avatar_url FROM members", "SELECT thumbnail_url FROM campaigns",
                "SELECT statement_url FROM campaigns", "SELECT url FROM campaign_images",
                "SELECT thumbnail_url FROM posts", "SELECT url FROM post_images",
                "SELECT url FROM post_inline_images", "SELECT logo_url FROM partners",
                "SELECT file_url FROM statements")) {
            assertTrue(sql.getValue().contains(expected), "missing reference source: " + expected);
        }
        assertTrue(sql.getValue().contains("UNION ALL"));
    }

    @Test
    void cleanup_doesNothing_whenCloudinaryIsNotConfigured() {
        when(appProperties.cloudinary()).thenReturn(new AppProperties.Cloudinary("", "", "", "clb-media"));

        job.cleanupOrphanedImages();

        verify(cloudinary, never()).api();
    }

    private void stubResources(String resourceType, List<Map<String, Object>> resources) {
        ApiResponse response = mock(ApiResponse.class);
        when(response.get("resources")).thenReturn(resources);
        when(response.get("next_cursor")).thenReturn(null);
        when(cloudinary.api()).thenReturn(api);
        try {
            when(api.resources(argThat(options -> options != null && resourceType.equals(options.get("resource_type")))))
                    .thenReturn(response);
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static Map<String, Object> resource(String publicId, Instant createdAt) {
        return Map.of("public_id", publicId, "created_at", createdAt.toString());
    }
}

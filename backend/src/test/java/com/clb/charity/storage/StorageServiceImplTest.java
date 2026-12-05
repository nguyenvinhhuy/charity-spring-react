package com.clb.charity.storage;

import com.clb.charity.common.config.AppProperties;
import com.clb.charity.common.exception.InvalidFileException;
import com.clb.charity.common.exception.StorageException;
import com.clb.charity.common.exception.TooManyRequestsException;
import com.clb.charity.common.ratelimit.SlidingWindowRateLimiter;
import com.clb.charity.storage.dto.response.UploadDocumentResponse;
import com.clb.charity.storage.service.impl.StorageServiceImpl;
import com.cloudinary.Cloudinary;
import com.cloudinary.Uploader;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StorageServiceImplTest {

    private static final Long MEMBER_ID = 1L;

    @Mock
    private Cloudinary cloudinary;

    @Mock
    private Uploader uploader;

    @Mock
    private AppProperties appProperties;

    // Real instance, not a mock, so rate-limit behavior is actually exercised.
    private final SlidingWindowRateLimiter rateLimiter = new SlidingWindowRateLimiter();

    private StorageServiceImpl storageService;

    @BeforeEach
    void setUp() {
        lenient().when(appProperties.cloudinary())
                .thenReturn(new AppProperties.Cloudinary("cloud", "key", "secret", "clb-media"));
        storageService = new StorageServiceImpl(cloudinary, appProperties, rateLimiter);
    }

    @Test
    void upload_exceedingPerMemberLimit_throwsTooManyRequests() {
        for (int i = 0; i < 20; i++) {
            // Rate limit is checked before file validation, so a null file is fine here.
            assertThrows(InvalidFileException.class, () -> storageService.upload(null, MEMBER_ID));
        }
        assertThrows(TooManyRequestsException.class, () -> storageService.upload(null, MEMBER_ID));
    }

    @Test
    void deleteByUrl_destroysTheFolderPrefixedPublicId() throws Exception {
        when(cloudinary.uploader()).thenReturn(uploader);
        String url = "https://res.cloudinary.com/cloud/image/upload/v1234567890/clb-media/abc-123.jpg";

        storageService.deleteByUrl(url);

        verify(uploader).destroy(eq("clb-media/abc-123"), anyMap());
    }

    @Test
    void upload_staffGetsAHigherLimitThanRegularMembers() {
        for (int i = 0; i < 200; i++) {
            // Rate limit is checked before file validation, so a null file is fine here.
            assertThrows(InvalidFileException.class, () -> storageService.upload(null, MEMBER_ID, true));
        }
        assertThrows(TooManyRequestsException.class, () -> storageService.upload(null, MEMBER_ID, true));
        // Staff and regular uploads draw from separate buckets.
        assertThrows(InvalidFileException.class, () -> storageService.upload(null, MEMBER_ID, false));
    }

    @Test
    void uploadDocument_storesPdfAsRawAssetWithPdfPublicId() throws Exception {
        when(cloudinary.uploader()).thenReturn(uploader);
        when(uploader.upload(any(), anyMap())).thenReturn(Map.of(
                "secure_url", "https://res.cloudinary.com/cloud/raw/upload/v1/clb-media/x.pdf"));
        MockMultipartFile file = pdf("../sao ke\u0007.pdf", "%PDF-1.7 content".getBytes());

        UploadDocumentResponse response = storageService.uploadDocument(file, MEMBER_ID);

        assertEquals("https://res.cloudinary.com/cloud/raw/upload/v1/clb-media/x.pdf", response.url());
        assertEquals(file.getSize(), response.sizeBytes());
        assertEquals("sao ke.pdf", response.originalName());
        ArgumentCaptor<Map<String, Object>> options = ArgumentCaptor.captor();
        verify(uploader).upload(any(), options.capture());
        assertEquals("raw", options.getValue().get("resource_type"));
        assertEquals("clb-media", options.getValue().get("folder"));
        assertTrue(options.getValue().get("public_id").toString().endsWith(".pdf"));
    }

    @Test
    void uploadDocument_rejectsFilesWithoutPdfMagicBytes() {
        MockMultipartFile fake = pdf("evil.pdf", "MZ this is an exe".getBytes());

        assertThrows(InvalidFileException.class, () -> storageService.uploadDocument(fake, MEMBER_ID));
        verifyNoInteractions(cloudinary);
    }

    @Test
    void uploadDocument_rejectsNonPdfContentType() {
        MockMultipartFile png = new MockMultipartFile("file", "a.png", "image/png", "%PDF-1.7".getBytes());

        assertThrows(InvalidFileException.class, () -> storageService.uploadDocument(png, MEMBER_ID));
        verifyNoInteractions(cloudinary);
    }

    @Test
    void uploadDocument_rejectsFilesOver10Megabytes() {
        byte[] tooBig = new byte[10 * 1024 * 1024 + 1];
        System.arraycopy("%PDF".getBytes(), 0, tooBig, 0, 4);

        assertThrows(InvalidFileException.class, () -> storageService.uploadDocument(pdf("big.pdf", tooBig), MEMBER_ID));
        verifyNoInteractions(cloudinary);
    }

    @Test
    void uploadDocument_acceptsExactly10Megabytes() throws Exception {
        when(cloudinary.uploader()).thenReturn(uploader);
        when(uploader.upload(any(), anyMap())).thenReturn(Map.of("secure_url", "https://x/raw/upload/v1/a.pdf"));
        byte[] exact = new byte[10 * 1024 * 1024];
        System.arraycopy("%PDF".getBytes(), 0, exact, 0, 4);

        UploadDocumentResponse response = storageService.uploadDocument(pdf("ok.pdf", exact), MEMBER_ID);

        assertEquals(exact.length, response.sizeBytes());
    }

    @Test
    void uploadDocument_rejectsEmptyAndNullFiles() {
        assertThrows(InvalidFileException.class, () -> storageService.uploadDocument(null, MEMBER_ID));
        assertThrows(InvalidFileException.class, () -> storageService.uploadDocument(pdf("e.pdf", new byte[0]), MEMBER_ID));
    }

    @Test
    void uploadDocument_wrapsCloudinaryFailuresAsStorageException() throws Exception {
        when(cloudinary.uploader()).thenReturn(uploader);
        when(uploader.upload(any(), anyMap())).thenThrow(new RuntimeException("boom"));

        assertThrows(StorageException.class,
                () -> storageService.uploadDocument(pdf("a.pdf", "%PDF-1.4".getBytes()), MEMBER_ID));
    }

    @Test
    void deleteByUrl_destroysRawAssetWithExtensionAndRawResourceType() throws Exception {
        when(cloudinary.uploader()).thenReturn(uploader);
        String url = "https://res.cloudinary.com/cloud/raw/upload/v1234567890/clb-media/abc-123.pdf";

        storageService.deleteByUrl(url);

        ArgumentCaptor<Map<String, Object>> options = ArgumentCaptor.captor();
        verify(uploader).destroy(eq("clb-media/abc-123.pdf"), options.capture());
        assertEquals("raw", options.getValue().get("resource_type"));
    }

    @Test
    void deleteByUrl_destroysImageAssetWithImageResourceType() throws Exception {
        when(cloudinary.uploader()).thenReturn(uploader);
        String url = "https://res.cloudinary.com/cloud/image/upload/f_auto/v1234567890/clb-media/abc-123.jpg";

        storageService.deleteByUrl(url);

        ArgumentCaptor<Map<String, Object>> options = ArgumentCaptor.captor();
        verify(uploader).destroy(eq("clb-media/abc-123"), options.capture());
        assertEquals("image", options.getValue().get("resource_type"));
    }

    private static MockMultipartFile pdf(String originalName, byte[] content) {
        return new MockMultipartFile("file", originalName, "application/pdf", content);
    }

    @Test
    void deleteByUrl_doesNothing_whenUrlIsBlank() {
        storageService.deleteByUrl("");
        storageService.deleteByUrl(null);
        // No Cloudinary interaction should happen for a blank/null URL.
    }

    @Test
    void deleteByUrl_swallowsCloudinaryFailures() throws Exception {
        when(cloudinary.uploader()).thenReturn(uploader);
        when(uploader.destroy(any(), anyMap())).thenThrow(new RuntimeException("boom"));
        String url = "https://res.cloudinary.com/cloud/image/upload/v1/clb-media/x.png";

        storageService.deleteByUrl(url);
    }

    @Test
    void deleteByUrl_insideTransaction_waitsForCommit() throws Exception {
        when(cloudinary.uploader()).thenReturn(uploader);
        String url = "https://res.cloudinary.com/cloud/image/upload/v1/clb-media/x.png";
        TransactionSynchronizationManager.initSynchronization();
        try {
            storageService.deleteByUrl(url);
            verifyNoInteractions(uploader);

            TransactionSynchronizationManager.getSynchronizations().forEach(TransactionSynchronization::afterCommit);
            verify(uploader).destroy(eq("clb-media/x"), anyMap());
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void deleteByUrl_insideRolledBackTransaction_keepsTheAsset() {
        String url = "https://res.cloudinary.com/cloud/image/upload/v1/clb-media/x.png";
        TransactionSynchronizationManager.initSynchronization();
        try {
            storageService.deleteByUrl(url);
            TransactionSynchronizationManager.getSynchronizations()
                    .forEach(sync -> sync.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
        verifyNoInteractions(cloudinary);
    }
}

package com.clb.charity.storage.controller;

import com.clb.charity.common.security.AuthPrincipal;
import com.clb.charity.storage.dto.response.MediaUploadResponse;
import com.clb.charity.storage.dto.response.UploadDocumentResponse;
import com.clb.charity.storage.service.StorageService;
import io.swagger.v3.oas.annotations.Operation;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Set;

@RestController
@RequestMapping("/api/v1/media")
@RequiredArgsConstructor
public class MediaController {

    private static final Set<String> STAFF_ROLES = Set.of("ADMIN", "CONTRIBUTOR");

    private final StorageService storageService;

    /**
     * Uploads an image and returns its public URL.
     *
     * @param file the multipart image file (jpeg/png/webp, max 5MB)
     * @param principal the authenticated principal, used to rate-limit uploads
     * @return the upload response with 201 status
     */
    @Operation(summary = "Upload an image (jpeg/png/webp, max 5MB) and get its public URL")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MediaUploadResponse> upload(@RequestPart("file") MultipartFile file,
                                                       @AuthenticationPrincipal AuthPrincipal principal) {
        // Compared by name so storage does not import the member feature's Role enum.
        boolean staff = STAFF_ROLES.contains(principal.role().name());
        String url = storageService.upload(file, principal.memberId(), staff);
        return ResponseEntity.status(HttpStatus.CREATED).body(new MediaUploadResponse(url));
    }

    /**
     * Uploads a PDF document and returns its public URL, size and original file name.
     *
     * @param file the multipart PDF file (application/pdf, max 10MB)
     * @param principal the authenticated staff principal, used to rate-limit uploads
     * @return the document upload response with 201 status
     */
    @Operation(summary = "Upload a PDF document (max 10MB) and get its public URL, size and original name")
    @PostMapping(path = "/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UploadDocumentResponse> uploadDocument(@RequestPart("file") MultipartFile file,
                                                                  @AuthenticationPrincipal AuthPrincipal principal) {
        UploadDocumentResponse response = storageService.uploadDocument(file, principal.memberId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}

package com.clb.charity.storage.dto.response;

public record UploadDocumentResponse(String url, long sizeBytes, String originalName) {
}

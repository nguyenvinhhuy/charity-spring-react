package com.clb.charity.statement.dto.response;

import org.jspecify.annotations.Nullable;

import java.time.Instant;

/** Outbound representation of a statement. */
public record StatementResponse(
        Long id,
        String title,
        @Nullable String titleEn,
        int periodYear,
        @Nullable Integer periodMonth,
        String fileUrl,
        @Nullable Long fileSizeBytes,
        @Nullable String originalName,
        @Nullable Long programId,
        @Nullable Long campaignId,
        @Nullable Long postId,
        Instant createdAt,
        Instant updatedAt
) {
}

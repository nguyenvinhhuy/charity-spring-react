package com.clb.charity.statement.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/** Inbound payload for creating or replacing a statement. */
public record StatementRequest(
        @NotBlank @Size(max = 255) String title,
        @Size(max = 255) @Nullable String titleEn,
        @NotNull @Min(2000) @Max(2100) Integer periodYear,
        @Min(1) @Max(12) @Nullable Integer periodMonth,
        @NotBlank @Size(max = 500) String fileUrl,
        @PositiveOrZero @Nullable Long fileSizeBytes,
        @Size(max = 255) @Nullable String originalName,
        @Nullable Long programId,
        @Nullable Long campaignId,
        @Nullable Long postId
) {
}

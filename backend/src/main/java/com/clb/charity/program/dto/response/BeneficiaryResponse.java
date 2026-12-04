package com.clb.charity.program.dto.response;

import org.jspecify.annotations.Nullable;

import java.time.Instant;
import java.time.LocalDate;

// Outbound support recipient with the full name, for staff only.
public record BeneficiaryResponse(
        Long id,
        Long programId,
        @Nullable Long campaignId,
        String fullName,
        @Nullable String area,
        String supportDescription,
        @Nullable Long amount,
        @Nullable LocalDate supportedOn,
        @Nullable String note,
        Instant createdAt,
        Instant updatedAt
) {
}

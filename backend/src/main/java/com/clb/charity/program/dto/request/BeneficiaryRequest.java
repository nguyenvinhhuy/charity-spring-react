package com.clb.charity.program.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

import java.time.LocalDate;

// Inbound payload for creating or replacing a support recipient of a program.
public record BeneficiaryRequest(
        @NotBlank @Size(max = 150) String fullName,
        @Size(max = 150) @Nullable String area,
        @NotBlank @Size(max = 500) String supportDescription,
        @PositiveOrZero @Nullable Long amount,
        @Nullable LocalDate supportedOn,
        @Size(max = 500) @Nullable String note,
        @Nullable Long campaignId
) {
}

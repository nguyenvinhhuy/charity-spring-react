package com.clb.charity.program.dto.response;

import org.jspecify.annotations.Nullable;

import java.time.LocalDate;

// Outbound support recipient safe for the public site: the name is masked and the internal note is omitted.
public record BeneficiaryPublicResponse(
        Long id,
        String displayName,
        @Nullable String area,
        String supportDescription,
        @Nullable Long amount,
        @Nullable LocalDate supportedOn
) {
}

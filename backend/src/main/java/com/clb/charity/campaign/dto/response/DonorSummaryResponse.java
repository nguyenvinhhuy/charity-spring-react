package com.clb.charity.campaign.dto.response;

import org.jspecify.annotations.Nullable;

import java.time.LocalDate;

// One public donor row: gifts under the same name are merged, and all unnamed gifts form a single anonymous row.
public record DonorSummaryResponse(
        @Nullable String donorName,
        boolean anonymous,
        long totalAmount,
        int donationCount,
        LocalDate lastDonatedAt
) {
}

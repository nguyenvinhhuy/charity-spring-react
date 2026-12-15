package com.clb.charity.campaign.dto.response;

// Outcome of a statement import: rows recorded, rows skipped as already present, and the amount added.
public record ImportDonationsResponse(
        int imported,
        int duplicates,
        long totalAmount
) {
}

package com.clb.charity.campaign.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

// A batch of statement rows to record as donations of one campaign.
public record ImportDonationsRequest(
        @NotEmpty @Size(max = 500) List<@Valid ImportDonationItem> items
) {
}

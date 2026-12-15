package com.clb.charity.campaign.dto.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

// Bank transaction numbers to look up among a campaign's already-recorded donations.
public record CheckDonationRefsRequest(
        @NotEmpty @Size(max = 500) List<@Size(max = 255) String> refs
) {
}

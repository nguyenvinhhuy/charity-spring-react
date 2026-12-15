package com.clb.charity.campaign.dto.response;

// A bank transaction number already recorded as a donation, and the campaign that holds it.
public record ExistingDonationRefResponse(
        String externalRef,
        Long campaignId,
        String campaignTitle
) {
}

package com.clb.charity.campaign.dto.response;

// Per-program totals over its non-draft campaigns, produced by a grouped JPQL query.
public record ProgramCampaignStats(
        Long programId,
        long campaignCount,
        long activeCampaignCount,
        long totalRaised,
        long donorCount
) {
}

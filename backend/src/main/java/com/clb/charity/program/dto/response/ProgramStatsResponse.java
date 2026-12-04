package com.clb.charity.program.dto.response;

// Aggregated figures of a program: its non-draft campaigns and its listed support recipients.
public record ProgramStatsResponse(
        long campaignCount,
        long activeCampaignCount,
        boolean hasActiveCampaign,
        long totalRaised,
        long donorCount,
        long beneficiaryCount,
        long totalSupport
) {
}

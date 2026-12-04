package com.clb.charity.campaign.dto.request;

import com.clb.charity.campaign.domain.CampaignCategory;
import com.clb.charity.campaign.domain.CampaignStatus;
import com.clb.charity.common.model.ProgramGroup;
import org.jspecify.annotations.Nullable;

// Optional criteria for listing campaigns; a null field means "any".
public record CampaignFilter(
        @Nullable CampaignStatus status,
        @Nullable CampaignCategory category,
        @Nullable String search,
        @Nullable Long programId,
        @Nullable ProgramGroup group,
        boolean includeDraft
) {

    /**
     * Creates a filter that matches every campaign, drafts included.
     *
     * @return the unrestricted filter
     */
    public static CampaignFilter all() {
        return new CampaignFilter(null, null, null, null, null, true);
    }
}

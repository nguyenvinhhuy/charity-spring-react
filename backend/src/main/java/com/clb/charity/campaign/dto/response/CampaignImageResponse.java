package com.clb.charity.campaign.dto.response;

import org.jspecify.annotations.Nullable;

public record CampaignImageResponse(
        Long id,
        String url,
        @Nullable String caption,
        @Nullable String captionEn,
        @Nullable String alt,
        int sortOrder
) {
}

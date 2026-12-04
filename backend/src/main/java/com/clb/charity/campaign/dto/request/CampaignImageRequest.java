package com.clb.charity.campaign.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/** One album photo; its position in the request list becomes its sort order. */
public record CampaignImageRequest(
        @NotBlank @Size(max = 500) String url,
        @Size(max = 500) @Nullable String caption,
        @Size(max = 500) @Nullable String captionEn,
        @Size(max = 255) @Nullable String alt
) {
}

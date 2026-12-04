package com.clb.charity.post.dto.response;

import org.jspecify.annotations.Nullable;

public record PostImageResponse(
        Long id,
        String url,
        @Nullable String caption,
        @Nullable String captionEn,
        @Nullable String alt,
        int sortOrder
) {
}

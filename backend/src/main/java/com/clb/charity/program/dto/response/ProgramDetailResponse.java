package com.clb.charity.program.dto.response;

import com.clb.charity.common.model.ProgramGroup;
import org.jspecify.annotations.Nullable;

import java.time.Instant;

// Outbound full program with its aggregated figures, used on the program page and the admin list.
public record ProgramDetailResponse(
        Long id,
        String slug,
        String name,
        @Nullable String nameEn,
        ProgramGroup programGroup,
        String icon,
        @Nullable String summary,
        @Nullable String summaryEn,
        @Nullable String description,
        @Nullable String descriptionEn,
        @Nullable String scheduleNote,
        @Nullable String scheduleNoteEn,
        @Nullable String thumbnailUrl,
        int displayOrder,
        boolean active,
        Instant createdAt,
        Instant updatedAt,
        ProgramStatsResponse stats
) {
}

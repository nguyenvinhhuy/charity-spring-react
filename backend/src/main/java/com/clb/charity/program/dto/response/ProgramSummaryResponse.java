package com.clb.charity.program.dto.response;

import com.clb.charity.common.model.ProgramGroup;
import org.jspecify.annotations.Nullable;

// Outbound list item of a program with its aggregated figures, used on the public home and programs pages.
public record ProgramSummaryResponse(
        Long id,
        String slug,
        String name,
        @Nullable String nameEn,
        ProgramGroup programGroup,
        String icon,
        @Nullable String summary,
        @Nullable String summaryEn,
        @Nullable String scheduleNote,
        @Nullable String scheduleNoteEn,
        @Nullable String thumbnailUrl,
        int displayOrder,
        boolean active,
        ProgramStatsResponse stats
) {
}

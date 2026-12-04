package com.clb.charity.program.dto.request;

import com.clb.charity.common.model.ProgramGroup;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

// Inbound payload for creating or replacing a program.
public record ProgramRequest(
        @NotBlank @Size(max = 255) String name,
        @Size(max = 255) @Nullable String nameEn,
        @NotNull ProgramGroup programGroup,
        @NotBlank @Size(max = 30) @Pattern(regexp = "[a-z0-9-]+", message = "Icon must be a lowercase key") String icon,
        @Size(max = 500) @Nullable String summary,
        @Size(max = 500) @Nullable String summaryEn,
        @Size(max = 20000) @Nullable String description,
        @Size(max = 20000) @Nullable String descriptionEn,
        @Size(max = 200) @Nullable String scheduleNote,
        @Size(max = 200) @Nullable String scheduleNoteEn,
        @Size(max = 500) @Nullable String thumbnailUrl,
        @Min(0) @Max(10000) int displayOrder,
        boolean active
) {
}

package com.clb.charity.program.dto.response;

import com.clb.charity.common.model.ProgramGroup;
import org.jspecify.annotations.Nullable;

// Minimal program reference other features embed in their own responses.
public record ProgramRefResponse(
        Long id,
        String slug,
        String name,
        @Nullable String nameEn,
        ProgramGroup programGroup
) {
}

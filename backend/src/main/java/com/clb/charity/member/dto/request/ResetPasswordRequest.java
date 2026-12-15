package com.clb.charity.member.dto.request;

import com.clb.charity.common.validation.ValidPassword;
import jakarta.validation.constraints.NotBlank;

public record ResetPasswordRequest(
        @NotBlank @ValidPassword String newPassword
) {
}

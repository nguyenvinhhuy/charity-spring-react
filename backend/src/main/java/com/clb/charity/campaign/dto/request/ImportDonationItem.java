package com.clb.charity.campaign.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

import java.time.LocalDate;

// One donation row parsed from a bank statement; externalRef is the bank's transaction number.
public record ImportDonationItem(
        @NotBlank @Size(max = 255) String externalRef,
        @Positive long amount,
        @Size(max = 150) @Nullable String donorName,
        @NotNull LocalDate donatedAt
) {
}

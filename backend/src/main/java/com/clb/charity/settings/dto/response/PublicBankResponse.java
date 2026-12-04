package com.clb.charity.settings.dto.response;

/** The club's donation bank account, safe to show publicly. */
public record PublicBankResponse(String bankName, String bankAccountNo, String bankAccountName) {
}

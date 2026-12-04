package com.clb.charity.settings.service;

import com.clb.charity.settings.dto.request.UpdateClubSettingsRequest;
import com.clb.charity.settings.dto.response.ClubSettingsResponse;
import com.clb.charity.settings.dto.response.PublicBankResponse;

/** Club-wide settings, currently limited to the default VietQR bank account. */
public interface ClubSettingsService {

    /**
     * Gets the current club settings.
     *
     * @return the club settings
     */
    ClubSettingsResponse get();

    /**
     * Gets the donation bank account in its publicly visible form.
     *
     * @return the public bank account details
     */
    PublicBankResponse getPublic();

    /**
     * Updates the club settings.
     *
     * @param request the new field values
     * @return the updated club settings
     */
    ClubSettingsResponse update(UpdateClubSettingsRequest request);
}

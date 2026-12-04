package com.clb.charity.settings;

import com.clb.charity.settings.domain.ClubSettings;
import com.clb.charity.settings.dto.response.PublicBankResponse;
import com.clb.charity.settings.mapper.ClubSettingsMapper;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ClubSettingsMapperTest {

    private final ClubSettingsMapper mapper = Mappers.getMapper(ClubSettingsMapper.class);

    @Test
    void toPublicResponse_exposesOnlyBankNameAccountNumberAndHolder() {
        ClubSettings settings = new ClubSettings();
        settings.setBankAccountNo("1234567890");
        settings.setBankAccountName("CLB Thien Nguyen");

        PublicBankResponse response = mapper.toPublicResponse(settings);

        assertEquals("MB Bank", response.bankName());
        assertEquals("1234567890", response.bankAccountNo());
        assertEquals("CLB Thien Nguyen", response.bankAccountName());
    }
}

package com.clb.charity.registration;

import com.clb.charity.registration.repository.CampaignRegistrationRepository;
import com.clb.charity.registration.service.impl.RegistrationCampaignDeletionGuard;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RegistrationCampaignDeletionGuardTest {

    @Mock
    private CampaignRegistrationRepository repository;

    @InjectMocks
    private RegistrationCampaignDeletionGuard guard;

    @Test
    void blocksWhenRecordsReferenceTheCampaign() {
        when(repository.existsByCampaignId(7L)).thenReturn(true);

        assertTrue(guard.blockingReason(7L).isPresent());
    }

    @Test
    void allowsWhenNothingReferencesTheCampaign() {
        when(repository.existsByCampaignId(7L)).thenReturn(false);

        assertTrue(guard.blockingReason(7L).isEmpty());
    }
}

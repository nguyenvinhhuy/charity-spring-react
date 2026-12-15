package com.clb.charity.statement;

import com.clb.charity.statement.repository.StatementRepository;
import com.clb.charity.statement.service.impl.StatementCampaignDeletionGuard;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StatementCampaignDeletionGuardTest {

    @Mock
    private StatementRepository repository;

    @InjectMocks
    private StatementCampaignDeletionGuard guard;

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

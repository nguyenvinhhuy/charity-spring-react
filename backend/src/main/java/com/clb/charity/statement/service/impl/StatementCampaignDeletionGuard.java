package com.clb.charity.statement.service.impl;

import com.clb.charity.campaign.service.CampaignDeletionGuard;
import com.clb.charity.statement.repository.StatementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Optional;

// Blocks deleting a campaign while statement records still point at it.
@Component
@RequiredArgsConstructor
public class StatementCampaignDeletionGuard implements CampaignDeletionGuard {

    private final StatementRepository repository;

    @Override
    public Optional<String> blockingReason(Long campaignId) {
        return repository.existsByCampaignId(campaignId) ? Optional.of("Statements are still linked to this campaign; remove or relink them first") : Optional.empty();
    }
}

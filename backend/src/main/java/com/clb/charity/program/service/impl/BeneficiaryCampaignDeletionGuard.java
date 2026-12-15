package com.clb.charity.program.service.impl;

import com.clb.charity.campaign.service.CampaignDeletionGuard;
import com.clb.charity.program.repository.ProgramBeneficiaryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Optional;

// Blocks deleting a campaign while program records still point at it.
@Component
@RequiredArgsConstructor
public class BeneficiaryCampaignDeletionGuard implements CampaignDeletionGuard {

    private final ProgramBeneficiaryRepository repository;

    @Override
    public Optional<String> blockingReason(Long campaignId) {
        return repository.existsByCampaignId(campaignId) ? Optional.of("Support recipients are still linked to this campaign; remove or relink them first") : Optional.empty();
    }
}

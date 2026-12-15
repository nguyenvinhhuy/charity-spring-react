package com.clb.charity.registration.service.impl;

import com.clb.charity.campaign.service.CampaignDeletionGuard;
import com.clb.charity.registration.repository.CampaignRegistrationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Optional;

// Blocks deleting a campaign while registration records still point at it.
@Component
@RequiredArgsConstructor
public class RegistrationCampaignDeletionGuard implements CampaignDeletionGuard {

    private final CampaignRegistrationRepository repository;

    @Override
    public Optional<String> blockingReason(Long campaignId) {
        return repository.existsByCampaignId(campaignId) ? Optional.of("This campaign still has event registrations; remove them first") : Optional.empty();
    }
}

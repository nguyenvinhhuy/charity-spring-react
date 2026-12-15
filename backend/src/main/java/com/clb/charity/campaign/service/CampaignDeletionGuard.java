package com.clb.charity.campaign.service;

import java.util.Optional;

// Lets another feature veto deleting a campaign it still references by id, without campaign reading that feature's data.
public interface CampaignDeletionGuard {

    /**
     * Explains why the campaign cannot be deleted from this feature's point of view.
     *
     * @param campaignId the campaign id
     * @return the reason deletion is blocked, or empty when nothing here references the campaign
     */
    Optional<String> blockingReason(Long campaignId);
}

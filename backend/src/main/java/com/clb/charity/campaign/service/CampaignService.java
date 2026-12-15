package com.clb.charity.campaign.service;

import com.clb.charity.campaign.domain.CampaignStatus;
import com.clb.charity.campaign.dto.request.CampaignFilter;
import com.clb.charity.campaign.dto.request.CreateCampaignRequest;
import com.clb.charity.campaign.dto.request.CreateDonationRequest;
import com.clb.charity.campaign.dto.request.ImportDonationsRequest;
import com.clb.charity.campaign.dto.request.UpdateCampaignRequest;
import com.clb.charity.campaign.dto.response.CampaignDetailResponse;
import com.clb.charity.campaign.dto.response.CampaignRegistrationContext;
import com.clb.charity.campaign.dto.response.CampaignStatsResponse;
import com.clb.charity.campaign.dto.response.CampaignSummaryResponse;
import com.clb.charity.campaign.dto.response.DonationResponse;
import com.clb.charity.campaign.dto.response.DonorSummaryResponse;
import com.clb.charity.campaign.dto.response.ExistingDonationRefResponse;
import com.clb.charity.campaign.dto.response.ImportDonationsResponse;
import com.clb.charity.campaign.dto.response.ProgramCampaignStats;
import com.clb.charity.campaign.dto.response.PublicCampaignStatsResponse;
import com.clb.charity.common.model.Granularity;
import com.clb.charity.member.domain.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.jspecify.annotations.Nullable;

import java.util.List;

/**
 * Campaign lifecycle and query operations.
 */
public interface CampaignService {

    /**
     * Lists campaigns matching the optional status, category, text, program and program-group criteria.
     *
     * @param filter the criteria, where a null field means any
     * @param pageable the page request
     * @return a page of campaign summaries
     */
    Page<CampaignSummaryResponse> list(CampaignFilter filter, Pageable pageable);

    /**
     * Totals the non-draft campaigns of every program that has at least one.
     *
     * @return one row per program
     */
    List<ProgramCampaignStats> statsByProgram();

    /**
     * Tells whether any campaign, drafts included, belongs to the program.
     *
     * @param programId the program id
     * @return true when at least one campaign references the program
     */
    boolean existsByProgramId(Long programId);

    /**
     * Lists the donors of a program's non-draft campaigns, merged per name, largest total first.
     *
     * @param programId the program id
     * @param pageable the page request
     * @return a page of donor rows
     */
    Page<DonorSummaryResponse> listDonorsByProgram(Long programId, Pageable pageable);

    /**
     * Gets the detail of the campaign identified by its slug.
     *
     * @param slug the campaign slug
     * @return the campaign detail
     */
    CampaignDetailResponse getBySlug(String slug);

    /**
     * Gets the detail of the campaign identified by its id.
     *
     * @param id the campaign id
     * @return the campaign detail
     */
    CampaignDetailResponse getById(Long id);

    /**
     * Creates a campaign in DRAFT status from the given request. Non-ADMIN callers cannot set the bank account fields —
     * the club's default bank account is used instead, regardless of what the request carries.
     *
     * @param request the campaign fields
     * @param createdBy id of the authoring member
     * @param requesterRole role of the authenticated caller
     * @return the created campaign detail
     */
    CampaignDetailResponse create(CreateCampaignRequest request, Long createdBy, Role requesterRole);

    /**
     * Updates the editable fields of an existing campaign. Non-ADMIN callers cannot change the bank account fields — the
     * campaign's existing values are kept regardless of what the request carries.
     *
     * @param id the campaign id
     * @param request the new field values
     * @param requesterRole role of the authenticated caller
     * @return the updated campaign detail
     */
    CampaignDetailResponse update(Long id, UpdateCampaignRequest request, Role requesterRole);

    /**
     * Transitions a campaign to the target status when the transition is allowed.
     *
     * @param id the campaign id
     * @param target the desired status
     * @return the updated campaign detail
     */
    CampaignDetailResponse changeStatus(Long id, CampaignStatus target);

    /**
     * Sets the amount raised and donor count for a campaign.
     *
     * @param id the campaign id
     * @param currentAmount the amount raised so far
     * @param donorCount the number of donors
     * @return the updated campaign detail
     */
    CampaignDetailResponse updateProgress(Long id, long currentAmount, int donorCount);

    /**
     * Deletes a campaign that is DRAFT, or started with no donations, raised amount or registrations, and has no
     * statements or recipients linked.
     *
     * @param id the campaign id
     */
    void delete(Long id);

    /**
     * Proxies the campaign's VietQR image as PNG bytes.
     *
     * @param slug the campaign slug
     * @param amount optional pre-filled amount, or null
     * @return the QR image as SVG bytes
     */
    byte[] generateQr(String slug, @Nullable Long amount);

    /**
     * Records a donation for a campaign and increases its cached raised amount and donor count.
     *
     * @param campaignId the campaign id
     * @param request the donation fields
     * @param createdBy id of the member recording the donation, or null
     * @return the created donation
     */
    DonationResponse addDonation(Long campaignId, CreateDonationRequest request, @Nullable Long createdBy);

    /**
     * Records many bank-statement rows as donations in one transaction, skipping rows already imported.
     *
     * @param campaignId the campaign id
     * @param request the statement rows
     * @param createdBy id of the member importing, or null
     * @return how many rows were recorded and skipped, and the amount added
     */
    ImportDonationsResponse importDonations(Long campaignId, ImportDonationsRequest request, @Nullable Long createdBy);

    /**
     * Returns which of the given bank transaction numbers are already recorded for the campaign's bank account,
     * in this or any other campaign.
     *
     * @param campaignId the campaign the import is for
     * @param refs the transaction numbers to look up
     * @return the existing ones, each with the campaign that holds it
     */
    List<ExistingDonationRefResponse> findExistingDonationRefs(Long campaignId, List<String> refs);

    /**
     * Deletes a donation and reverses its contribution to the campaign's cached totals.
     *
     * @param campaignId the campaign id
     * @param donationId the donation id
     */
    void deleteDonation(Long campaignId, Long donationId);

    /**
     * Lists a campaign's donations, most recent first.
     *
     * @param campaignId the campaign id
     * @param pageable the page request
     * @return a page of donations
     */
    Page<DonationResponse> listDonations(Long campaignId, Pageable pageable);

    /**
     * Builds aggregated campaign and donation statistics for the dashboard.
     *
     * @param granularity the time bucket for the donation series
     * @return the aggregated statistics
     */
    CampaignStatsResponse stats(Granularity granularity);

    /**
     * Builds the campaign and donation totals safe to expose on the public site.
     *
     * @return the public-safe aggregated totals
     */
    PublicCampaignStatsResponse publicStats();

    /**
     * Records one view of a campaign, incrementing its cached view count.
     *
     * @param id the campaign id
     */
    void recordView(Long id);

    /**
     * Returns a campaign's capacity and event start date, used by the registration feature to
     * check availability and cancellation eligibility without loading the full campaign detail.
     *
     * @param id the campaign id
     * @return the registration context
     */
    CampaignRegistrationContext getRegistrationContext(Long id);
}

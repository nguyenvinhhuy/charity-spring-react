package com.clb.charity.program.service;

import com.clb.charity.campaign.dto.response.CampaignSummaryResponse;
import com.clb.charity.campaign.dto.response.DonorSummaryResponse;
import com.clb.charity.common.model.ProgramGroup;
import com.clb.charity.program.dto.response.BeneficiaryPublicResponse;
import com.clb.charity.program.dto.response.ProgramDetailResponse;
import com.clb.charity.program.dto.response.ProgramSummaryResponse;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

// Program reads and the delete rule that need campaign data, split from ProgramService to avoid a dependency cycle.
public interface ProgramInsightService {

    /**
     * Lists the active programs with their figures, in display order.
     *
     * @param group optional group filter, or null for all groups
     * @return the public program list
     */
    List<ProgramSummaryResponse> listPublic(@Nullable ProgramGroup group);

    /**
     * Lists every program, active or not, with its full fields and figures.
     *
     * @return the admin program list in display order
     */
    List<ProgramDetailResponse> listManage();

    /**
     * Gets an active program with its figures.
     *
     * @param slug the program slug
     * @return the program detail
     */
    ProgramDetailResponse getPublic(String slug);

    /**
     * Lists the non-draft campaigns of an active program.
     *
     * @param slug the program slug
     * @param pageable the page request
     * @return a page of campaign summaries
     */
    Page<CampaignSummaryResponse> campaigns(String slug, Pageable pageable);

    /**
     * Lists the donors of an active program, merged per name.
     *
     * @param slug the program slug
     * @param pageable the page request
     * @return a page of donor rows
     */
    Page<DonorSummaryResponse> donors(String slug, Pageable pageable);

    /**
     * Lists the support recipients of an active program with masked names.
     *
     * @param slug the program slug
     * @param pageable the page request
     * @return a page of public beneficiaries
     */
    Page<BeneficiaryPublicResponse> beneficiaries(String slug, Pageable pageable);

    /**
     * Deletes a program unless a campaign still belongs to it.
     *
     * @param id the program id
     */
    void delete(Long id);
}

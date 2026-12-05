package com.clb.charity.program.service.impl;

import com.clb.charity.campaign.dto.request.CampaignFilter;
import com.clb.charity.campaign.dto.response.CampaignSummaryResponse;
import com.clb.charity.campaign.dto.response.DonorSummaryResponse;
import com.clb.charity.campaign.dto.response.ProgramCampaignStats;
import com.clb.charity.campaign.service.CampaignService;
import com.clb.charity.common.exception.ProgramDeletionNotAllowedException;
import com.clb.charity.common.exception.ProgramNotFoundException;
import com.clb.charity.common.model.ProgramGroup;
import com.clb.charity.program.domain.Program;
import com.clb.charity.program.dto.response.BeneficiaryPublicResponse;
import com.clb.charity.program.dto.response.ProgramDetailResponse;
import com.clb.charity.program.dto.response.ProgramStatsResponse;
import com.clb.charity.program.dto.response.ProgramSummaryResponse;
import com.clb.charity.program.mapper.ProgramMapper;
import com.clb.charity.program.repository.BeneficiaryTotals;
import com.clb.charity.program.repository.ProgramBeneficiaryRepository;
import com.clb.charity.program.repository.ProgramRepository;
import com.clb.charity.program.service.ProgramInsightService;
import com.clb.charity.program.service.ProgramService;
import com.clb.charity.statement.service.StatementService;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ProgramInsightServiceImpl implements ProgramInsightService {

    private static final String ATTACHED_CAMPAIGNS = "campaigns";
    private static final String ATTACHED_RECIPIENTS = "recipients";
    private static final String ATTACHED_STATEMENTS = "statements";

    private final ProgramRepository programRepository;
    private final ProgramBeneficiaryRepository beneficiaryRepository;
    private final ProgramMapper programMapper;
    private final ProgramService programService;
    private final CampaignService campaignService;
    private final StatementService statementService;

    @Override
    public List<ProgramSummaryResponse> listPublic(@Nullable ProgramGroup group) {
        List<Program> programs = group == null
                ? programRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc()
                : programRepository.findByActiveTrueAndProgramGroupOrderByDisplayOrderAscIdAsc(group);
        Map<Long, ProgramStatsResponse> stats = statsByProgram();
        return programs.stream().map(p -> programMapper.toSummary(p, figuresOf(stats, p))).toList();
    }

    @Override
    public List<ProgramDetailResponse> listManage() {
        Map<Long, ProgramStatsResponse> stats = statsByProgram();
        return programRepository.findAllByOrderByDisplayOrderAscIdAsc().stream()
                .map(p -> programMapper.toDetail(p, figuresOf(stats, p)))
                .toList();
    }

    @Override
    public ProgramDetailResponse getPublic(String slug) {
        Program program = loadActiveBySlug(slug);
        return programMapper.toDetail(program, figuresOf(statsByProgram(), program));
    }

    @Override
    public Page<CampaignSummaryResponse> campaigns(String slug, Pageable pageable) {
        Long programId = programService.getActiveBySlug(slug).id();
        return campaignService.list(new CampaignFilter(null, null, null, programId, null, false), pageable);
    }

    @Override
    public Page<DonorSummaryResponse> donors(String slug, Pageable pageable) {
        return campaignService.listDonorsByProgram(programService.getActiveBySlug(slug).id(), pageable);
    }

    @Override
    public Page<BeneficiaryPublicResponse> beneficiaries(String slug, Pageable pageable) {
        return programService.listPublicBeneficiaries(programService.getActiveBySlug(slug).id(), pageable);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        // Recipients would cascade away silently and statements would point at a missing program, so refuse instead.
        if (campaignService.existsByProgramId(id)) {
            throw new ProgramDeletionNotAllowedException(ATTACHED_CAMPAIGNS);
        }
        if (beneficiaryRepository.existsByProgramId(id)) {
            throw new ProgramDeletionNotAllowedException(ATTACHED_RECIPIENTS);
        }
        if (statementService.existsByProgramId(id)) {
            throw new ProgramDeletionNotAllowedException(ATTACHED_STATEMENTS);
        }
        programService.delete(id);
    }

    /**
     * Combines per-program campaign totals and beneficiary totals into one figures map, keyed by program id.
     *
     * @return the figures of every program that has campaigns or beneficiaries
     */
    private Map<Long, ProgramStatsResponse> statsByProgram() {
        Map<Long, ProgramCampaignStats> campaignTotals = campaignService.statsByProgram().stream()
                .collect(Collectors.toMap(ProgramCampaignStats::programId, Function.identity()));
        Map<Long, BeneficiaryTotals> beneficiaryTotals = beneficiaryRepository.totalsByProgram().stream()
                .collect(Collectors.toMap(BeneficiaryTotals::programId, Function.identity()));
        return programRepository.findAll().stream().collect(Collectors.toMap(
                Program::getId,
                p -> statsOf(campaignTotals.get(p.getId()), beneficiaryTotals.get(p.getId()))));
    }

    /**
     * Combines one program's campaign totals and beneficiary totals into its figures, with zeros for missing parts.
     *
     * @param campaigns the program's campaign totals, or null when it has no non-draft campaign
     * @param beneficiaries the program's beneficiary totals, or null when it lists no recipient
     * @return the program figures
     */
    public static ProgramStatsResponse statsOf(@Nullable ProgramCampaignStats campaigns,
                                        @Nullable BeneficiaryTotals beneficiaries) {
        long active = campaigns == null ? 0 : campaigns.activeCampaignCount();
        return new ProgramStatsResponse(
                campaigns == null ? 0 : campaigns.campaignCount(),
                active,
                active > 0,
                campaigns == null ? 0 : campaigns.totalRaised(),
                campaigns == null ? 0 : campaigns.donorCount(),
                beneficiaries == null ? 0 : beneficiaries.count(),
                beneficiaries == null ? 0 : beneficiaries.totalAmount());
    }

    /**
     * Looks up a program's figures in the map, falling back to all zeros.
     *
     * @param stats the figures map keyed by program id
     * @param program the program
     * @return the program's figures
     */
    private static ProgramStatsResponse figuresOf(Map<Long, ProgramStatsResponse> stats, Program program) {
        return stats.getOrDefault(program.getId(), statsOf(null, null));
    }

    /**
     * Loads an active program by slug or throws when it is not found or inactive.
     *
     * @param slug the program slug
     * @return the program entity
     */
    private Program loadActiveBySlug(String slug) {
        return programRepository.findBySlug(slug)
                .filter(Program::isActive)
                .orElseThrow(() -> new ProgramNotFoundException(slug));
    }
}

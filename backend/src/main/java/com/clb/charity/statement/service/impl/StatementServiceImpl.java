package com.clb.charity.statement.service.impl;

import com.clb.charity.campaign.service.CampaignService;
import com.clb.charity.common.config.AppProperties;
import com.clb.charity.common.exception.InvalidFileException;
import com.clb.charity.common.exception.StatementNotFoundException;
import com.clb.charity.program.service.ProgramService;
import com.clb.charity.statement.domain.Statement;
import com.clb.charity.statement.dto.request.StatementRequest;
import com.clb.charity.statement.dto.response.StatementResponse;
import com.clb.charity.statement.dto.response.StatementSummaryResponse;
import com.clb.charity.statement.mapper.StatementMapper;
import com.clb.charity.statement.repository.StatementRepository;
import com.clb.charity.statement.service.StatementService;
import com.clb.charity.storage.service.StorageService;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.regex.Pattern;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class StatementServiceImpl implements StatementService {

    private static final String CLOUDINARY_URL_PREFIX = "^https://res\\.cloudinary\\.com/";
    private static final String CLOUDINARY_RAW_URL_SUFFIX = "/raw/upload/\\S+$";
    private static final String ANY_CLOUD_NAME = "[^/]+";

    private final StatementRepository statementRepository;
    private final StatementMapper statementMapper;
    private final StorageService storageService;
    private final CampaignService campaignService;
    private final ProgramService programService;
    private final AppProperties appProperties;

    @Override
    public Page<StatementResponse> list(@Nullable Integer year, @Nullable Long programId, @Nullable Long campaignId,
                                        @Nullable Long postId, Pageable pageable) {
        // The order is fixed by the query, so any client-supplied sort is dropped.
        Pageable unsorted = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
        return statementRepository.search(year, programId, campaignId, postId, unsorted)
                .map(statementMapper::toResponse);
    }

    @Override
    public List<Integer> years() {
        return statementRepository.findDistinctYears();
    }

    @Override
    public boolean existsByProgramId(Long programId) {
        return statementRepository.existsByProgramId(programId);
    }

    @Override
    public StatementSummaryResponse summary() {
        List<Statement> latest = statementRepository.findMostRecentPeriod(PageRequest.of(0, 1));
        Integer latestYear = latest.isEmpty() ? null : latest.getFirst().getPeriodYear();
        Integer latestMonth = latest.isEmpty() ? null : latest.getFirst().getPeriodMonth();
        return new StatementSummaryResponse(
                statementRepository.count(),
                latestYear,
                latestMonth,
                statementRepository.findLastUpdatedAt(),
                campaignService.publicStats().totalRaised());
    }

    @Override
    @Transactional
    public StatementResponse create(StatementRequest request, Long createdBy) {
        validateFileUrl(request.fileUrl());
        validateCampaignExists(request.campaignId());
        validateProgramExists(request.programId());
        Statement statement = statementMapper.toEntity(request);
        statement.setCreatedBy(createdBy);
        return statementMapper.toResponse(statementRepository.save(statement));
    }

    @Override
    @Transactional
    public StatementResponse update(Long id, StatementRequest request) {
        Statement statement = loadById(id);
        String previousFileUrl = statement.getFileUrl();
        boolean fileChanged = !previousFileUrl.equals(request.fileUrl());
        if (fileChanged) {
            validateFileUrl(request.fileUrl());
        }
        if (!Objects.equals(statement.getCampaignId(), request.campaignId())) {
            validateCampaignExists(request.campaignId());
        }
        if (!Objects.equals(statement.getProgramId(), request.programId())) {
            validateProgramExists(request.programId());
        }
        statementMapper.updateEntity(request, statement);
        Statement saved = statementRepository.save(statement);
        if (fileChanged) {
            storageService.deleteByUrl(previousFileUrl);
        }
        return statementMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Statement statement = loadById(id);
        statementRepository.delete(statement);
        storageService.deleteByUrl(statement.getFileUrl());
    }

    /**
     * Loads a statement by id or throws when it is not found.
     *
     * @param id the statement id
     * @return the statement entity
     */
    private Statement loadById(Long id) {
        return statementRepository.findById(id)
                .orElseThrow(() -> new StatementNotFoundException(String.valueOf(id)));
    }

    /**
     * Rejects a file URL that is not a raw Cloudinary asset of this system's cloud account.
     *
     * @param fileUrl the submitted file URL
     */
    private void validateFileUrl(String fileUrl) {
        String cloudName = appProperties.cloudinary().cloudName();
        // Falls back to any cloud name when none is configured (local dev), so the shape is still enforced.
        String cloudPattern = cloudName == null || cloudName.isBlank() ? ANY_CLOUD_NAME : Pattern.quote(cloudName);
        if (!Pattern.matches(CLOUDINARY_URL_PREFIX + cloudPattern + CLOUDINARY_RAW_URL_SUFFIX, fileUrl)) {
            throw new InvalidFileException("File URL must be a document uploaded through the media endpoint");
        }
    }

    /**
     * Ensures the referenced campaign exists, throwing the campaign-not-found error otherwise.
     *
     * @param campaignId the campaign id, or null when the statement is not tied to a campaign
     */
    private void validateCampaignExists(@Nullable Long campaignId) {
        if (campaignId != null) {
            campaignService.getById(campaignId);
        }
    }

    /**
     * Ensures the referenced program exists, throwing the program-not-found error otherwise.
     *
     * @param programId the program id, or null when the statement is not tied to a program
     */
    private void validateProgramExists(@Nullable Long programId) {
        if (programId != null) {
            programService.getRef(programId);
        }
    }
}

package com.clb.charity.program.service.impl;

import com.clb.charity.common.exception.BeneficiaryNotFoundException;
import com.clb.charity.common.exception.DuplicateSlugException;
import com.clb.charity.common.exception.ProgramNotFoundException;
import com.clb.charity.common.model.ProgramGroup;
import com.clb.charity.common.util.SlugUtil;
import com.clb.charity.program.domain.Program;
import com.clb.charity.program.domain.ProgramBeneficiary;
import com.clb.charity.program.dto.request.BeneficiaryRequest;
import com.clb.charity.program.dto.request.ProgramRequest;
import com.clb.charity.program.dto.response.BeneficiaryPublicResponse;
import com.clb.charity.program.dto.response.BeneficiaryResponse;
import com.clb.charity.program.dto.response.ProgramRefResponse;
import com.clb.charity.program.dto.response.ProgramResponse;
import com.clb.charity.program.mapper.ProgramMapper;
import com.clb.charity.program.repository.ProgramBeneficiaryRepository;
import com.clb.charity.program.repository.ProgramRepository;
import com.clb.charity.program.service.ProgramService;
import com.clb.charity.storage.service.StorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ProgramServiceImpl implements ProgramService {

    private final ProgramRepository programRepository;
    private final ProgramBeneficiaryRepository beneficiaryRepository;
    private final ProgramMapper programMapper;
    private final StorageService storageService;

    @Override
    public ProgramResponse getById(Long id) {
        return programMapper.toResponse(loadById(id));
    }

    @Override
    public ProgramResponse getActiveBySlug(String slug) {
        return programMapper.toResponse(loadActiveBySlug(slug));
    }

    @Override
    public ProgramRefResponse getRef(Long id) {
        return programMapper.toRef(loadById(id));
    }

    @Override
    public Map<Long, ProgramRefResponse> findRefs(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return programRepository.findAllById(ids).stream()
                .map(programMapper::toRef)
                .collect(Collectors.toMap(ProgramRefResponse::id, Function.identity()));
    }

    @Override
    public List<Long> activeIdsByGroup(ProgramGroup group) {
        return programRepository.findActiveIdsByGroup(group);
    }

    @Override
    @Transactional
    public ProgramResponse create(ProgramRequest request) {
        String slug = SlugUtil.slugify(request.name());
        if (programRepository.existsBySlug(slug)) {
            throw new DuplicateSlugException(slug);
        }
        Program program = programMapper.toEntity(request);
        program.setSlug(slug);
        return programMapper.toResponse(programRepository.save(program));
    }

    @Override
    @Transactional
    public ProgramResponse update(Long id, ProgramRequest request) {
        Program program = loadById(id);
        String previousThumbnail = program.getThumbnailUrl();
        programMapper.updateEntity(request, program);
        Program saved = programRepository.save(program);
        if (previousThumbnail != null && !Objects.equals(previousThumbnail, saved.getThumbnailUrl())) {
            storageService.deleteByUrl(previousThumbnail);
        }
        return programMapper.toResponse(saved);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Program program = loadById(id);
        programRepository.delete(program);
        if (program.getThumbnailUrl() != null) {
            storageService.deleteByUrl(program.getThumbnailUrl());
        }
    }

    @Override
    public Page<BeneficiaryPublicResponse> listPublicBeneficiaries(Long programId, Pageable pageable) {
        return pageOfBeneficiaries(programId, pageable).map(programMapper::toPublicBeneficiary);
    }

    @Override
    public Page<BeneficiaryResponse> listBeneficiaries(Long programId, Pageable pageable) {
        return pageOfBeneficiaries(programId, pageable).map(programMapper::toBeneficiaryResponse);
    }

    @Override
    @Transactional
    public BeneficiaryResponse addBeneficiary(Long programId, BeneficiaryRequest request) {
        loadById(programId);
        ProgramBeneficiary beneficiary = programMapper.toBeneficiaryEntity(request);
        beneficiary.setProgramId(programId);
        return programMapper.toBeneficiaryResponse(beneficiaryRepository.save(beneficiary));
    }

    @Override
    @Transactional
    public BeneficiaryResponse updateBeneficiary(Long programId, Long beneficiaryId, BeneficiaryRequest request) {
        ProgramBeneficiary beneficiary = loadBeneficiary(programId, beneficiaryId);
        programMapper.updateBeneficiary(request, beneficiary);
        return programMapper.toBeneficiaryResponse(beneficiaryRepository.save(beneficiary));
    }

    @Override
    @Transactional
    public void deleteBeneficiary(Long programId, Long beneficiaryId) {
        beneficiaryRepository.delete(loadBeneficiary(programId, beneficiaryId));
    }

    /**
     * Loads a program by id or throws when it is not found.
     *
     * @param id the program id
     * @return the program entity
     */
    private Program loadById(Long id) {
        return programRepository.findById(id).orElseThrow(() -> new ProgramNotFoundException(String.valueOf(id)));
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

    /**
     * Loads a beneficiary of the given program or throws when it is not found there.
     *
     * @param programId the owning program id
     * @param beneficiaryId the beneficiary id
     * @return the beneficiary entity
     */
    private ProgramBeneficiary loadBeneficiary(Long programId, Long beneficiaryId) {
        return beneficiaryRepository.findById(beneficiaryId)
                .filter(b -> b.getProgramId().equals(programId))
                .orElseThrow(() -> new BeneficiaryNotFoundException(String.valueOf(beneficiaryId)));
    }

    /**
     * Loads one page of a program's beneficiaries after checking the program exists.
     *
     * @param programId the program id
     * @param pageable the page request (sort dropped; the query fixes the order)
     * @return the page of beneficiary entities
     */
    private Page<ProgramBeneficiary> pageOfBeneficiaries(Long programId, Pageable pageable) {
        loadById(programId);
        Pageable unsorted = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize());
        return beneficiaryRepository.findByProgram(programId, unsorted);
    }
}

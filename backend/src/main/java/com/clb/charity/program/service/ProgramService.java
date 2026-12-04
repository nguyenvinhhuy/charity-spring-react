package com.clb.charity.program.service;

import com.clb.charity.common.model.ProgramGroup;
import com.clb.charity.program.dto.request.BeneficiaryRequest;
import com.clb.charity.program.dto.request.ProgramRequest;
import com.clb.charity.program.dto.response.BeneficiaryPublicResponse;
import com.clb.charity.program.dto.response.BeneficiaryResponse;
import com.clb.charity.program.dto.response.ProgramRefResponse;
import com.clb.charity.program.dto.response.ProgramResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Collection;
import java.util.List;
import java.util.Map;

// Program catalogue and support-recipient operations that need no campaign data.
public interface ProgramService {

    /**
     * Gets a program by its id, active or not.
     *
     * @param id the program id
     * @return the program
     */
    ProgramResponse getById(Long id);

    /**
     * Gets an active program by its slug.
     *
     * @param slug the program slug
     * @return the program
     */
    ProgramResponse getActiveBySlug(String slug);

    /**
     * Gets the minimal reference of a program, failing when it does not exist.
     *
     * @param id the program id
     * @return the program reference
     */
    ProgramRefResponse getRef(Long id);

    /**
     * Looks up the minimal references of several programs at once; unknown ids are simply absent.
     *
     * @param ids the program ids
     * @return the references keyed by program id
     */
    Map<Long, ProgramRefResponse> findRefs(Collection<Long> ids);

    /**
     * Lists the ids of the active programs in a group.
     *
     * @param group the program group
     * @return the program ids
     */
    List<Long> activeIdsByGroup(ProgramGroup group);

    /**
     * Creates a program, deriving its slug from the name.
     *
     * @param request the program fields
     * @return the created program
     */
    ProgramResponse create(ProgramRequest request);

    /**
     * Replaces a program's editable fields; the slug never changes.
     *
     * @param id the program id
     * @param request the new field values
     * @return the updated program
     */
    ProgramResponse update(Long id, ProgramRequest request);

    /**
     * Deletes a program, its beneficiaries and its thumbnail; callers must first ensure no campaign uses it.
     *
     * @param id the program id
     */
    void delete(Long id);

    /**
     * Lists a program's recipients with masked names, for the public site.
     *
     * @param programId the program id
     * @param pageable the page request
     * @return a page of public beneficiaries
     */
    Page<BeneficiaryPublicResponse> listPublicBeneficiaries(Long programId, Pageable pageable);

    /**
     * Lists a program's recipients with their full names, for staff.
     *
     * @param programId the program id
     * @param pageable the page request
     * @return a page of beneficiaries
     */
    Page<BeneficiaryResponse> listBeneficiaries(Long programId, Pageable pageable);

    /**
     * Adds a support recipient to a program.
     *
     * @param programId the program id
     * @param request the recipient fields
     * @return the created recipient
     */
    BeneficiaryResponse addBeneficiary(Long programId, BeneficiaryRequest request);

    /**
     * Replaces a recipient's editable fields.
     *
     * @param programId the owning program id
     * @param beneficiaryId the recipient id
     * @param request the new field values
     * @return the updated recipient
     */
    BeneficiaryResponse updateBeneficiary(Long programId, Long beneficiaryId, BeneficiaryRequest request);

    /**
     * Deletes a recipient.
     *
     * @param programId the owning program id
     * @param beneficiaryId the recipient id
     */
    void deleteBeneficiary(Long programId, Long beneficiaryId);
}

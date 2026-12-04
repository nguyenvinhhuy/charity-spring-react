package com.clb.charity.program.controller;

import com.clb.charity.campaign.dto.response.CampaignSummaryResponse;
import com.clb.charity.campaign.dto.response.DonorSummaryResponse;
import com.clb.charity.common.model.ProgramGroup;
import com.clb.charity.program.dto.request.BeneficiaryRequest;
import com.clb.charity.program.dto.request.ProgramRequest;
import com.clb.charity.program.dto.response.BeneficiaryPublicResponse;
import com.clb.charity.program.dto.response.BeneficiaryResponse;
import com.clb.charity.program.dto.response.ProgramDetailResponse;
import com.clb.charity.program.dto.response.ProgramResponse;
import com.clb.charity.program.dto.response.ProgramSummaryResponse;
import com.clb.charity.program.service.ProgramInsightService;
import com.clb.charity.program.service.ProgramService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/programs")
@RequiredArgsConstructor
public class ProgramController {

    private final ProgramService programService;
    private final ProgramInsightService programInsightService;

    /**
     * Lists the active programs with their figures.
     *
     * @param group optional program group filter
     * @return the programs in display order
     */
    @Operation(summary = "List active programs with their figures")
    @GetMapping
    public List<ProgramSummaryResponse> list(@RequestParam(required = false) @Nullable ProgramGroup group) {
        return programInsightService.listPublic(group);
    }

    /**
     * Lists every program, active or not, for the admin screen.
     *
     * @return the programs in display order
     */
    @Operation(summary = "List all programs including inactive ones (ADMIN)")
    @GetMapping("/manage")
    public List<ProgramDetailResponse> listManage() {
        return programInsightService.listManage();
    }

    /**
     * Gets one active program with its figures.
     *
     * @param slug the program slug
     * @return the program detail
     */
    @Operation(summary = "Get a program by slug")
    @GetMapping("/{slug}")
    public ProgramDetailResponse get(@PathVariable String slug) {
        return programInsightService.getPublic(slug);
    }

    /**
     * Lists the campaigns of a program.
     *
     * @param slug the program slug
     * @param pageable the page request
     * @return a page of campaign summaries
     */
    @Operation(summary = "List the campaigns of a program")
    @GetMapping("/{slug}/campaigns")
    public PagedModel<CampaignSummaryResponse> campaigns(@PathVariable String slug, Pageable pageable) {
        return new PagedModel<>(programInsightService.campaigns(slug, pageable));
    }

    /**
     * Lists the donors of a program, merged per name with unnamed gifts shown as anonymous.
     *
     * @param slug the program slug
     * @param pageable the page request
     * @return a page of donor rows
     */
    @Operation(summary = "List the donors of a program")
    @GetMapping("/{slug}/donors")
    public PagedModel<DonorSummaryResponse> donors(@PathVariable String slug, Pageable pageable) {
        return new PagedModel<>(programInsightService.donors(slug, pageable));
    }

    /**
     * Lists the support recipients of a program with masked names.
     *
     * @param slug the program slug
     * @param pageable the page request
     * @return a page of public beneficiaries
     */
    @Operation(summary = "List the support recipients of a program (names masked)")
    @GetMapping("/{slug}/beneficiaries")
    public PagedModel<BeneficiaryPublicResponse> beneficiaries(@PathVariable String slug, Pageable pageable) {
        return new PagedModel<>(programInsightService.beneficiaries(slug, pageable));
    }

    /**
     * Creates a program.
     *
     * @param request the program fields
     * @return the created program with 201 status
     */
    @Operation(summary = "Create a program (ADMIN)")
    @PostMapping
    public ResponseEntity<ProgramResponse> create(@Valid @RequestBody ProgramRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(programService.create(request));
    }

    /**
     * Replaces a program's editable fields.
     *
     * @param id the program id
     * @param request the new field values
     * @return the updated program
     */
    @Operation(summary = "Update a program (ADMIN)")
    @PutMapping("/{id}")
    public ProgramResponse update(@PathVariable Long id, @Valid @RequestBody ProgramRequest request) {
        return programService.update(id, request);
    }

    /**
     * Deletes a program that has no campaigns.
     *
     * @param id the program id
     * @return an empty 204 response
     */
    @Operation(summary = "Delete a program that has no campaigns (ADMIN)")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        programInsightService.delete(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Lists a program's support recipients with their full names.
     *
     * @param id the program id
     * @param pageable the page request
     * @return a page of beneficiaries
     */
    @Operation(summary = "List a program's support recipients with full names (ADMIN)")
    @GetMapping("/{id}/beneficiaries/manage")
    public PagedModel<BeneficiaryResponse> listBeneficiaries(@PathVariable Long id, Pageable pageable) {
        return new PagedModel<>(programService.listBeneficiaries(id, pageable));
    }

    /**
     * Adds a support recipient to a program.
     *
     * @param id the program id
     * @param request the recipient fields
     * @return the created recipient with 201 status
     */
    @Operation(summary = "Add a support recipient to a program (ADMIN)")
    @PostMapping("/{id}/beneficiaries")
    public ResponseEntity<BeneficiaryResponse> addBeneficiary(@PathVariable Long id,
                                                              @Valid @RequestBody BeneficiaryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(programService.addBeneficiary(id, request));
    }

    /**
     * Replaces a support recipient's editable fields.
     *
     * @param id the program id
     * @param beneficiaryId the recipient id
     * @param request the new field values
     * @return the updated recipient
     */
    @Operation(summary = "Update a support recipient (ADMIN)")
    @PutMapping("/{id}/beneficiaries/{beneficiaryId}")
    public BeneficiaryResponse updateBeneficiary(@PathVariable Long id, @PathVariable Long beneficiaryId,
                                                 @Valid @RequestBody BeneficiaryRequest request) {
        return programService.updateBeneficiary(id, beneficiaryId, request);
    }

    /**
     * Deletes a support recipient.
     *
     * @param id the program id
     * @param beneficiaryId the recipient id
     * @return an empty 204 response
     */
    @Operation(summary = "Delete a support recipient (ADMIN)")
    @DeleteMapping("/{id}/beneficiaries/{beneficiaryId}")
    public ResponseEntity<Void> deleteBeneficiary(@PathVariable Long id, @PathVariable Long beneficiaryId) {
        programService.deleteBeneficiary(id, beneficiaryId);
        return ResponseEntity.noContent().build();
    }
}

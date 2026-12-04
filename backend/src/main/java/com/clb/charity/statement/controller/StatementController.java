package com.clb.charity.statement.controller;

import com.clb.charity.common.security.AuthPrincipal;
import com.clb.charity.statement.dto.request.StatementRequest;
import com.clb.charity.statement.dto.response.StatementResponse;
import com.clb.charity.statement.dto.response.StatementSummaryResponse;
import com.clb.charity.statement.service.StatementService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
@RequestMapping("/api/v1/statements")
@RequiredArgsConstructor
public class StatementController {

    private final StatementService statementService;

    /**
     * Lists statements with optional year and related program/campaign/post filters.
     *
     * @param year optional period year filter
     * @param programId optional related program id filter
     * @param campaignId optional related campaign id filter
     * @param postId optional related post id filter
     * @param pageable the page request
     * @return a page of statements, most recent period first
     */
    @Operation(summary = "List financial statements")
    @GetMapping
    public PagedModel<StatementResponse> list(@RequestParam(required = false) @Nullable Integer year,
                                              @RequestParam(required = false) @Nullable Long programId,
                                              @RequestParam(required = false) @Nullable Long campaignId,
                                              @RequestParam(required = false) @Nullable Long postId,
                                              Pageable pageable) {
        return new PagedModel<>(statementService.list(year, programId, campaignId, postId, pageable));
    }

    /**
     * Lists the years that have at least one statement.
     *
     * @return the years in descending order
     */
    @Operation(summary = "List the years that have statements")
    @GetMapping("/years")
    public List<Integer> years() {
        return statementService.years();
    }

    /**
     * Returns the headline figures for the public statements page.
     *
     * @return the statement summary
     */
    @Operation(summary = "Get the statements summary (file count, latest period, total raised)")
    @GetMapping("/summary")
    public StatementSummaryResponse summary() {
        return statementService.summary();
    }

    /**
     * Creates a statement.
     *
     * @param request the statement fields
     * @param principal the authenticated principal
     * @return the created statement with 201 status
     */
    @Operation(summary = "Create a financial statement (CONTRIBUTOR/ADMIN)")
    @PostMapping
    public ResponseEntity<StatementResponse> create(@Valid @RequestBody StatementRequest request,
                                                    @AuthenticationPrincipal AuthPrincipal principal) {
        StatementResponse created = statementService.create(request, principal.memberId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * Updates an existing statement's fields.
     *
     * @param id the statement id
     * @param request the new field values
     * @return the updated statement
     */
    @Operation(summary = "Update a financial statement (CONTRIBUTOR/ADMIN)")
    @PutMapping("/{id}")
    public StatementResponse update(@PathVariable Long id, @Valid @RequestBody StatementRequest request) {
        return statementService.update(id, request);
    }

    /**
     * Deletes a statement together with its stored file.
     *
     * @param id the statement id
     * @return an empty 204 response
     */
    @Operation(summary = "Delete a financial statement and its file (ADMIN)")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        statementService.delete(id);
        return ResponseEntity.noContent().build();
    }
}

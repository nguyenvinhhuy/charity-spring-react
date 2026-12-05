package com.clb.charity.statement.service;

import com.clb.charity.statement.dto.request.StatementRequest;
import com.clb.charity.statement.dto.response.StatementResponse;
import com.clb.charity.statement.dto.response.StatementSummaryResponse;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

/** Financial statement document listing and authoring operations. */
public interface StatementService {

    /**
     * Lists statements, most recent period first, filtered by optional year and related entity ids.
     *
     * @param year optional period year, or null for any
     * @param programId optional related program id, or null for any
     * @param campaignId optional related campaign id, or null for any
     * @param postId optional related post id, or null for any
     * @param pageable the page request (its sort is ignored; the order is fixed)
     * @return a page of statements
     */
    Page<StatementResponse> list(@Nullable Integer year, @Nullable Long programId, @Nullable Long campaignId,
                                 @Nullable Long postId, Pageable pageable);

    /**
     * Tells whether any statement is linked to the program.
     *
     * @param programId the program id
     * @return true when at least one statement references the program
     */
    boolean existsByProgramId(Long programId);

    /**
     * Lists the distinct years that have at least one statement, newest first.
     *
     * @return the years in descending order
     */
    List<Integer> years();

    /**
     * Builds the headline figures shown on the public statements page.
     *
     * @return the file count, latest period, last update time and total raised
     */
    StatementSummaryResponse summary();

    /**
     * Creates a statement from the given request.
     *
     * @param request the statement fields
     * @param createdBy id of the authoring member
     * @return the created statement
     */
    StatementResponse create(StatementRequest request, Long createdBy);

    /**
     * Replaces the editable fields of an existing statement, deleting the old file when the file URL changes.
     *
     * @param id the statement id
     * @param request the new field values
     * @return the updated statement
     */
    StatementResponse update(Long id, StatementRequest request);

    /**
     * Deletes a statement together with its stored file.
     *
     * @param id the statement id
     */
    void delete(Long id);
}

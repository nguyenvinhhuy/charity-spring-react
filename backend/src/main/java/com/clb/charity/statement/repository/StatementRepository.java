package com.clb.charity.statement.repository;

import com.clb.charity.statement.domain.Statement;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;

@Repository
public interface StatementRepository extends JpaRepository<Statement, Long> {

    boolean existsByProgramId(Long programId);

    boolean existsByCampaignId(Long campaignId);

    /**
     * Searches statements by optional year and owner, newest period first.
     *
     * @param year the period year, or null for all years
     * @param programId the owning program, or null
     * @param campaignId the owning campaign, or null
     * @param postId the owning post, or null
     * @param pageable the page request
     * @return the matching page
     */
    @Query("""
            SELECT s FROM Statement s
            WHERE (:year IS NULL OR s.periodYear = :year)
              AND (:programId IS NULL OR s.programId = :programId)
              AND (:campaignId IS NULL OR s.campaignId = :campaignId)
              AND (:postId IS NULL OR s.postId = :postId)
            ORDER BY s.periodYear DESC, s.periodMonth DESC NULLS FIRST, s.createdAt DESC, s.id DESC
            """)
    Page<Statement> search(@Param("year") @Nullable Integer year,
                           @Param("programId") @Nullable Long programId,
                           @Param("campaignId") @Nullable Long campaignId,
                           @Param("postId") @Nullable Long postId,
                           Pageable pageable);

    /**
     * Lists the years that have at least one statement, newest first.
     *
     * @return the distinct years
     */
    @Query("SELECT DISTINCT s.periodYear FROM Statement s ORDER BY s.periodYear DESC")
    List<Integer> findDistinctYears();

    /**
     * Finds the statements of the most recent period first.
     *
     * @param pageable the page request (typically size 1)
     * @return the statements ordered newest period first
     */
    @Query("SELECT s FROM Statement s ORDER BY s.periodYear DESC, s.periodMonth DESC NULLS LAST, s.createdAt DESC")
    List<Statement> findMostRecentPeriod(Pageable pageable);

    /**
     * Finds when any statement was last updated.
     *
     * @return the latest update time, or null when there are no statements
     */
    @Query("SELECT MAX(s.updatedAt) FROM Statement s")
    @Nullable Instant findLastUpdatedAt();
}

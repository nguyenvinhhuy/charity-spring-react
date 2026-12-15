package com.clb.charity.campaign.repository;

import com.clb.charity.campaign.domain.Campaign;
import com.clb.charity.campaign.domain.CampaignCategory;
import com.clb.charity.campaign.domain.CampaignStatus;
import com.clb.charity.campaign.dto.response.ProgramCampaignStats;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.jspecify.annotations.Nullable;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface CampaignRepository extends JpaRepository<Campaign, Long> {

    Optional<Campaign> findBySlug(String slug);

    boolean existsBySlug(String slug);

    @Modifying
    @Query("UPDATE Campaign c SET c.viewCount = c.viewCount + 1 WHERE c.id = :id")
    void incrementViewCount(@Param("id") Long id);

    boolean existsByProgramId(Long programId);

    /**
     * Loads a campaign under a write lock so concurrent money changes on it queue up instead of overwriting.
     *
     * @param id the campaign id
     * @return the locked campaign, if it exists
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Campaign c where c.id = :id")
    Optional<Campaign> findByIdForUpdate(@Param("id") Long id);

    /**
     * Searches campaigns by optional status, category, text, program and program group.
     *
     * @param status the status, or null for any
     * @param category the category, or null for any
     * @param search text matched against title/titleEn, or null for any
     * @param programId the owning program, or null for any
     * @param filterByGroup whether to restrict to {@code groupProgramIds}
     * @param groupProgramIds the program ids of the requested group (ignored unless {@code filterByGroup}; never empty)
     * @param includeDraft whether DRAFT campaigns may be returned
     * @param pageable the page request
     * @return the matching page
     */
    @Query("""
            SELECT c FROM Campaign c
            WHERE (:status IS NULL OR c.status = :status)
              AND (:category IS NULL OR c.category = :category)
              AND (:programId IS NULL OR c.programId = :programId)
              AND (:filterByGroup = false OR c.programId IN :groupProgramIds)
              AND (:includeDraft = true OR c.status <> com.clb.charity.campaign.domain.CampaignStatus.DRAFT)
              AND (:search IS NULL OR LOWER(c.title) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))
                   OR LOWER(c.titleEn) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')))
            """)
    Page<Campaign> search(@Param("status") @Nullable CampaignStatus status,
                          @Param("category") @Nullable CampaignCategory category,
                          @Param("search") @Nullable String search,
                          @Param("programId") @Nullable Long programId,
                          @Param("filterByGroup") boolean filterByGroup,
                          @Param("groupProgramIds") Collection<Long> groupProgramIds,
                          @Param("includeDraft") boolean includeDraft,
                          Pageable pageable);

    /**
     * Lists the ids of a program's non-draft campaigns.
     *
     * @param programId the program id
     * @return the campaign ids
     */
    @Query("SELECT c.id FROM Campaign c WHERE c.programId = :programId "
            + "AND c.status <> com.clb.charity.campaign.domain.CampaignStatus.DRAFT")
    List<Long> findPublicIdsByProgramId(@Param("programId") Long programId);

    /**
     * Totals the non-draft campaigns of every program that has any.
     *
     * @return one row per program
     */
    @Query("""
            SELECT new com.clb.charity.campaign.dto.response.ProgramCampaignStats(
                c.programId,
                COUNT(c),
                SUM(CASE WHEN c.status = com.clb.charity.campaign.domain.CampaignStatus.ACTIVE THEN 1L ELSE 0L END),
                COALESCE(SUM(c.currentAmount), 0L),
                COALESCE(SUM(c.donorCount), 0L))
            FROM Campaign c
            WHERE c.programId IS NOT NULL AND c.status <> com.clb.charity.campaign.domain.CampaignStatus.DRAFT
            GROUP BY c.programId
            """)
    List<ProgramCampaignStats> totalsByProgram();
}

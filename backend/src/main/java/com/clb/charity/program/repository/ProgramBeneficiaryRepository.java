package com.clb.charity.program.repository;

import com.clb.charity.program.domain.ProgramBeneficiary;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProgramBeneficiaryRepository extends JpaRepository<ProgramBeneficiary, Long> {

    /**
     * Lists a program's beneficiaries, most recently supported first.
     *
     * @param programId the owning program id
     * @param pageable the page request (its sort is ignored; the order is fixed by the query)
     * @return the matching page
     */
    @Query("""
            SELECT b FROM ProgramBeneficiary b
            WHERE b.programId = :programId
            ORDER BY b.supportedOn DESC NULLS LAST, b.id DESC
            """)
    Page<ProgramBeneficiary> findByProgram(@Param("programId") Long programId, Pageable pageable);

    boolean existsByProgramId(Long programId);

    boolean existsByCampaignId(Long campaignId);

    /**
     * Counts a program's beneficiaries and sums their support amounts, per program.
     *
     * @return one row per program that has at least one beneficiary
     */
    @Query("""
            SELECT new com.clb.charity.program.repository.BeneficiaryTotals(
                b.programId, COUNT(b), COALESCE(SUM(b.amount), 0))
            FROM ProgramBeneficiary b
            GROUP BY b.programId
            """)
    List<BeneficiaryTotals> totalsByProgram();
}

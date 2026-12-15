package com.clb.charity.campaign.repository;

import com.clb.charity.campaign.domain.Donation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface DonationRepository extends JpaRepository<Donation, Long> {

    boolean existsByCampaignId(Long campaignId);

    /**
     * Finds donations already recorded, in any campaign, for the given bank transaction numbers on one account.
     *
     * @param sourceAccount the receiving bank account number
     * @param refs the transaction numbers to look up
     * @return the matching donations
     */
    List<Donation> findBySourceAccountAndExternalRefIn(String sourceAccount, Collection<String> refs);

    Page<Donation> findByCampaignIdOrderByDonatedAtDescIdDesc(Long campaignId, Pageable pageable);

    List<Donation> findByCampaignIdOrderByDonatedAtDescIdDesc(Long campaignId);

    List<Donation> findAllByOrderByDonatedAtAsc();

    List<Donation> findByCampaignIdIn(Collection<Long> campaignIds);

    List<Donation> findTop20ByOrderByCreatedAtDesc();
}

package com.clb.charity.program.repository;

// Per-program beneficiary count and summed support amount, produced by a grouped JPQL query.
public record BeneficiaryTotals(Long programId, long count, long totalAmount) {
}

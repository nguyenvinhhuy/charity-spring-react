package com.clb.charity.statement.dto.response;

import org.jspecify.annotations.Nullable;

import java.time.Instant;

/**
 * Headline figures for the public statements page.
 *
 * @param fileCount number of published statement files
 * @param latestPeriodYear year of the most recent covered period, or null when there are no statements
 * @param latestPeriodMonth month of the most recent covered period, or null for a whole-year period or no statements
 * @param lastUpdatedAt when a statement was last added or changed, or null when there are no statements
 * @param totalRaised total amount received across all campaigns
 */
public record StatementSummaryResponse(
        long fileCount,
        @Nullable Integer latestPeriodYear,
        @Nullable Integer latestPeriodMonth,
        @Nullable Instant lastUpdatedAt,
        long totalRaised
) {
}

import { api } from "@/api/axios"
import type { ExistingDonationRef, ImportDonationItem, ImportDonationsResult } from "@/features/donation/types"

/**
 * Looks up which bank transaction numbers are already recorded for the campaign's bank account, in any campaign.
 *
 * @param campaignId the campaign the import is for
 * @param refs the transaction numbers to look up
 * @returns the existing ones, each with the campaign that holds it
 */
export async function checkDonationRefs(campaignId: number, refs: string[]): Promise<ExistingDonationRef[]> {
  const { data } = await api.post<ExistingDonationRef[]>(`/campaigns/${campaignId}/donations/import/check`, { refs })
  return data
}

/**
 * Records many bank-statement rows as donations of a campaign, skipping rows already imported.
 *
 * @param campaignId the campaign id
 * @param items the statement rows to record
 * @returns how many rows were recorded and skipped, and the amount added
 */
export async function importDonations(campaignId: number, items: ImportDonationItem[]): Promise<ImportDonationsResult> {
  const { data } = await api.post<ImportDonationsResult>(`/campaigns/${campaignId}/donations/import`, { items })
  return data
}

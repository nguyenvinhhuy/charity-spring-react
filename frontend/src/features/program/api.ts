import { api } from "@/api/axios"
import type { CampaignSummary } from "@/types/campaign"
import type { Page } from "@/types/common"
import type {
  DonorSummary,
  ListProgramPageParams,
  ProgramDetail,
  ProgramGroup,
  ProgramSummary,
  PublicBeneficiary,
} from "@/features/program/types"

/**
 * Lists the active programs with their figures, in display order.
 *
 * @param group optional group to restrict the list to
 */
export async function listPrograms(group?: ProgramGroup): Promise<ProgramSummary[]> {
  const { data } = await api.get<ProgramSummary[]>("/programs", { params: { group } })
  return data
}

/**
 * Fetches one active program with its figures.
 *
 * @param slug the program slug
 */
export async function getProgram(slug: string): Promise<ProgramDetail> {
  const { data } = await api.get<ProgramDetail>(`/programs/${slug}`)
  return data
}

/**
 * Lists the campaigns of a program.
 *
 * @param slug the program slug
 * @param params pagination options
 */
export async function listProgramCampaigns(
  slug: string,
  params: ListProgramPageParams = {},
): Promise<Page<CampaignSummary>> {
  const { data } = await api.get<Page<CampaignSummary>>(`/programs/${slug}/campaigns`, { params })
  return data
}

/**
 * Lists the donors of a program, merged per name.
 *
 * @param slug the program slug
 * @param params pagination options
 */
export async function listProgramDonors(slug: string, params: ListProgramPageParams = {}): Promise<Page<DonorSummary>> {
  const { data } = await api.get<Page<DonorSummary>>(`/programs/${slug}/donors`, { params })
  return data
}

/**
 * Lists the support recipients of a program with masked names.
 *
 * @param slug the program slug
 * @param params pagination options
 */
export async function listProgramBeneficiaries(
  slug: string,
  params: ListProgramPageParams = {},
): Promise<Page<PublicBeneficiary>> {
  const { data } = await api.get<Page<PublicBeneficiary>>(`/programs/${slug}/beneficiaries`, { params })
  return data
}

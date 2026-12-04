import { api } from "@/api/axios"
import type { CampaignSummary } from "@/types/campaign"
import type { Page } from "@/types/common"
import type {
  Beneficiary,
  BeneficiaryRequest,
  DonorSummary,
  ListProgramPageParams,
  ProgramDetail,
  ProgramGroup,
  ProgramRequest,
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

/** Lists every program, active or not, with its figures (admin). */
export async function listProgramsManage(): Promise<ProgramDetail[]> {
  const { data } = await api.get<ProgramDetail[]>("/programs/manage")
  return data
}

/**
 * Creates a program (admin).
 *
 * @param payload the program fields
 */
export async function createProgram(payload: ProgramRequest): Promise<ProgramDetail> {
  const { data } = await api.post<ProgramDetail>("/programs", payload)
  return data
}

/**
 * Replaces a program's fields (admin).
 *
 * @param id program id
 * @param payload the new program fields
 */
export async function updateProgram(id: number, payload: ProgramRequest): Promise<ProgramDetail> {
  const { data } = await api.put<ProgramDetail>(`/programs/${id}`, payload)
  return data
}

/**
 * Deletes a program that has no campaigns (admin).
 *
 * @param id program id
 */
export async function deleteProgram(id: number): Promise<void> {
  await api.delete(`/programs/${id}`)
}

/**
 * Lists a program's recipients with full names (admin).
 *
 * @param id program id
 * @param params pagination options
 */
export async function listBeneficiariesManage(
  id: number,
  params: ListProgramPageParams = {},
): Promise<Page<Beneficiary>> {
  const { data } = await api.get<Page<Beneficiary>>(`/programs/${id}/beneficiaries/manage`, { params })
  return data
}

/**
 * Adds a recipient to a program (admin).
 *
 * @param id program id
 * @param payload the recipient fields
 */
export async function createBeneficiary(id: number, payload: BeneficiaryRequest): Promise<Beneficiary> {
  const { data } = await api.post<Beneficiary>(`/programs/${id}/beneficiaries`, payload)
  return data
}

/**
 * Replaces a recipient's fields (admin).
 *
 * @param id program id
 * @param beneficiaryId recipient id
 * @param payload the new recipient fields
 */
export async function updateBeneficiary(
  id: number,
  beneficiaryId: number,
  payload: BeneficiaryRequest,
): Promise<Beneficiary> {
  const { data } = await api.put<Beneficiary>(`/programs/${id}/beneficiaries/${beneficiaryId}`, payload)
  return data
}

/**
 * Removes a recipient from a program (admin).
 *
 * @param id program id
 * @param beneficiaryId recipient id
 */
export async function deleteBeneficiary(id: number, beneficiaryId: number): Promise<void> {
  await api.delete(`/programs/${id}/beneficiaries/${beneficiaryId}`)
}

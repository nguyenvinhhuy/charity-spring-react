// The four groups a program belongs to; mirrors the backend ProgramGroup enum.
export type ProgramGroup = "REGULAR" | "ANNUAL" | "LONG_TERM" | "BUDDHIST"

// Aggregated figures of a program over its non-draft campaigns and listed recipients.
export interface ProgramStats {
  campaignCount: number
  activeCampaignCount: number
  hasActiveCampaign: boolean
  totalRaised: number
  donorCount: number
  beneficiaryCount: number
  totalSupport: number
}

// A program as listed on the home and programs pages.
export interface ProgramSummary {
  id: number
  slug: string
  name: string
  nameEn: string | null
  programGroup: ProgramGroup
  icon: string
  summary: string | null
  summaryEn: string | null
  scheduleNote: string | null
  scheduleNoteEn: string | null
  thumbnailUrl: string | null
  displayOrder: number
  active: boolean
  stats: ProgramStats
}

// A program with every field, as shown on its own page.
export interface ProgramDetail extends ProgramSummary {
  description: string | null
  descriptionEn: string | null
  createdAt: string
  updatedAt: string
}

// Minimal program reference embedded in campaign responses.
export interface ProgramRef {
  id: number
  slug: string
  name: string
  nameEn: string | null
  programGroup: ProgramGroup
}

// One public donor row: same-name gifts are merged and unnamed gifts form a single anonymous row.
export interface DonorSummary {
  donorName: string | null
  anonymous: boolean
  totalAmount: number
  donationCount: number
  lastDonatedAt: string
}

// A support recipient as shown publicly: the name is already masked by the server.
export interface PublicBeneficiary {
  id: number
  displayName: string
  area: string | null
  supportDescription: string
  amount: number | null
  supportedOn: string | null
}

export interface ListProgramPageParams {
  page?: number
  size?: number
}

// Inbound payload for creating or replacing a program.
export interface ProgramRequest {
  name: string
  nameEn: string | null
  programGroup: ProgramGroup
  icon: string
  summary: string | null
  summaryEn: string | null
  description: string | null
  descriptionEn: string | null
  scheduleNote: string | null
  scheduleNoteEn: string | null
  thumbnailUrl: string | null
  displayOrder: number
  active: boolean
}

// A support recipient as seen by staff, with the full name.
export interface Beneficiary {
  id: number
  programId: number
  campaignId: number | null
  fullName: string
  area: string | null
  supportDescription: string
  amount: number | null
  supportedOn: string | null
  note: string | null
  createdAt: string
  updatedAt: string
}

// Inbound payload for creating or replacing a support recipient.
export interface BeneficiaryRequest {
  fullName: string
  area: string | null
  supportDescription: string
  amount: number | null
  supportedOn: string | null
  note: string | null
  campaignId: number | null
}

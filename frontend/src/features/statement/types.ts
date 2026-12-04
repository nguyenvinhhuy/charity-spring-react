/** A financial statement document as returned by the API. */
export interface Statement {
  id: number
  title: string
  titleEn: string | null
  periodYear: number
  /** 1-12, or null when the statement covers the whole year. */
  periodMonth: number | null
  fileUrl: string
  fileSizeBytes: number | null
  originalName: string | null
  programId: number | null
  campaignId: number | null
  postId: number | null
  createdAt: string
  updatedAt: string
}

/** Create/update payload for a statement. */
export interface StatementRequest {
  title: string
  titleEn: string | null
  periodYear: number
  periodMonth: number | null
  fileUrl: string
  fileSizeBytes: number | null
  originalName: string | null
  programId: number | null
  campaignId: number | null
  postId: number | null
}

/** Headline numbers shown at the top of the transparency page. */
export interface StatementSummary {
  fileCount: number
  latestPeriodYear: number | null
  latestPeriodMonth: number | null
  lastUpdatedAt: string | null
  totalRaised: number
}

/** The club's public bank account, shown on the transparency page. */
export interface PublicBank {
  bankName: string
  bankAccountNo: string
  bankAccountName: string
}

export interface ListStatementsParams {
  year?: number
  programId?: number
  campaignId?: number
  postId?: number
  page?: number
  size?: number
}

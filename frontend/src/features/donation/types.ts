// One incoming-money row read from a bank statement file.
export interface StatementRow {
  externalRef: string
  amount: number
  donorName: string
  // ISO yyyy-MM-dd.
  donatedAt: string
}

// What the parser found: credit rows to offer, plus counts of skipped debit, repeated and over-long-reference rows.
export interface ParsedStatement {
  rows: StatementRow[]
  ignoredDebits: number
  duplicatesInFile: number
  skippedLongRefs: number
}

// Payload row for the bulk-import endpoint.
export interface ImportDonationItem {
  externalRef: string
  amount: number
  donorName: string | null
  donatedAt: string
}

// Outcome returned by the bulk-import endpoint.
export interface ImportDonationsResult {
  imported: number
  duplicates: number
  totalAmount: number
}

// A bank transaction number already recorded as a donation, and the campaign that holds it.
export interface ExistingDonationRef {
  externalRef: string
  campaignId: number
  campaignTitle: string
}

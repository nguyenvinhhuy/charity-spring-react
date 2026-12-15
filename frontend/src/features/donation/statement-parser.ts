import { readSheet } from "read-excel-file/browser"
import type { CellValue } from "read-excel-file/browser"
import type { ParsedStatement, StatementRow } from "@/features/donation/types"

// Header texts of the MB Bank account statement ("Sổ phụ chi tiết") columns this parser needs.
const HEADER_DATE = "ngày giao dịch"
const HEADER_REF = "số bút toán"
const HEADER_CREDIT = "phát sinh có"
const HEADER_DEBIT = "phát sinh nợ"
const HEADER_PARTY_PREFIX = "đơn vị"
const MAX_DONOR_NAME_LENGTH = 150
// Matches the database column and request limit for a bank transaction number.
const MAX_REF_LENGTH = 255
const DATE_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})/

// Why a file could not be read as a bank statement; the UI maps each code to a translated message.
export type StatementParseErrorCode = "unreadable" | "noHeader" | "noRows"

// Thrown when the chosen file is not a usable bank statement.
export class StatementParseError extends Error {
  readonly code: StatementParseErrorCode

  /**
   * Builds the error for the given failure reason.
   *
   * @param code why the file could not be read
   */
  constructor(code: StatementParseErrorCode) {
    super(code)
    this.code = code
  }
}

/**
 * Lower-cases and trims a cell so header cells can be matched regardless of spacing and case.
 *
 * @param cell the raw cell value
 */
function normalize(cell: CellValue | null | undefined): string {
  return typeof cell === "string" ? cell.normalize("NFC").trim().toLowerCase() : ""
}

/**
 * Converts a cell holding "1,000,000", 1000000 or empty into a whole number of VND, or 0 when empty or invalid.
 *
 * @param cell the raw cell value
 */
function parseAmount(cell: CellValue | null | undefined): number {
  if (typeof cell === "number") return Math.round(cell)
  if (typeof cell !== "string") return 0
  const amount = Number(cell.replace(/,/g, "").trim())
  return Number.isFinite(amount) ? Math.round(amount) : 0
}

/**
 * Left-pads a number with zeros to two digits.
 *
 * @param n the number to pad
 */
function pad2(n: number): string {
  return String(n).padStart(2, "0")
}

/**
 * Converts a "dd/MM/yyyy HH:mm:ss" cell (or a real date cell) into an ISO yyyy-MM-dd date, or null when invalid.
 *
 * @param cell the raw cell value
 */
function parseDate(cell: CellValue | null | undefined): string | null {
  if (cell instanceof Date) {
    // The library builds date cells in UTC from the sheet's wall-clock time, so UTC getters keep the calendar day.
    return `${cell.getUTCFullYear()}-${pad2(cell.getUTCMonth() + 1)}-${pad2(cell.getUTCDate())}`
  }
  const match = typeof cell === "string" ? DATE_PATTERN.exec(cell.trim()) : null
  return match ? `${match[3]}-${match[2]}-${match[1]}` : null
}

/**
 * Reads a bank statement .xlsx and returns its incoming-money rows; debit rows are only counted.
 *
 * @param file the statement file chosen by the admin
 * @returns the donation rows in file order plus counts of skipped debit, repeated and over-long-reference rows
 * @throws StatementParseError when the file cannot be read, has no statement table, or has no credit rows
 */
export async function parseBankStatement(file: File): Promise<ParsedStatement> {
  let sheet
  try {
    sheet = await readSheet(file)
  } catch {
    throw new StatementParseError("unreadable")
  }
  const headerIndex = sheet.findIndex((row) => row.some((cell) => normalize(cell) === HEADER_DATE))
  if (headerIndex < 0) throw new StatementParseError("noHeader")

  const header = sheet[headerIndex].map(normalize)
  const dateCol = header.indexOf(HEADER_DATE)
  const refCol = header.indexOf(HEADER_REF)
  const creditCol = header.indexOf(HEADER_CREDIT)
  const debitCol = header.indexOf(HEADER_DEBIT)
  const partyCol = header.findIndex((text) => text.startsWith(HEADER_PARTY_PREFIX))
  if (refCol < 0 || creditCol < 0) throw new StatementParseError("noHeader")

  const rows: StatementRow[] = []
  let ignoredDebits = 0
  let duplicatesInFile = 0
  let skippedLongRefs = 0
  const seenRefs = new Set<string>()
  for (const row of sheet.slice(headerIndex + 1)) {
    const donatedAt = parseDate(row[dateCol])
    const externalRef = String(row[refCol] ?? "").trim()
    // The English sub-header and the totals rows carry no valid date, so they fall out here.
    if (!donatedAt || !externalRef) continue
    // A reference over the limit would make the whole import request fail, so that row is left out and reported.
    if (externalRef.length > MAX_REF_LENGTH) {
      skippedLongRefs += 1
      continue
    }
    const amount = parseAmount(row[creditCol])
    if (amount <= 0) {
      if (debitCol >= 0 && parseAmount(row[debitCol]) > 0) ignoredDebits += 1
      continue
    }
    const donorName =
      partyCol >= 0
        ? String(row[partyCol] ?? "")
            .trim()
            .slice(0, MAX_DONOR_NAME_LENGTH)
        : ""
    // A repeated bank transaction number is the same transaction, so only the first row is kept.
    if (seenRefs.has(externalRef)) {
      duplicatesInFile += 1
      continue
    }
    seenRefs.add(externalRef)
    rows.push({ externalRef, amount, donorName, donatedAt })
  }
  if (rows.length === 0) throw new StatementParseError("noRows")
  return { rows, ignoredDebits, duplicatesInFile, skippedLongRefs }
}

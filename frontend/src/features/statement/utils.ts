import type { TFunction } from "i18next"
import type { Statement } from "@/features/statement/types"

const RAW_UPLOAD_MARKER = "/raw/upload/"
const BYTES_PER_KB = 1024
const BYTES_PER_MB = BYTES_PER_KB * 1024

/** The twelve months, used by the period selects. */
export const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const

/**
 * Checks whether a statement's file is a PDF uploaded to this site rather than an external link.
 *
 * @param fileUrl the statement's file URL
 */
export function isHostedPdf(fileUrl: string): boolean {
  return fileUrl.includes(RAW_UPLOAD_MARKER)
}

/**
 * Turns a hosted PDF URL into one the browser downloads instead of displaying; other URLs pass through.
 *
 * @param fileUrl the statement's file URL
 */
export function downloadUrl(fileUrl: string): string {
  return isHostedPdf(fileUrl) ? fileUrl.replace(RAW_UPLOAD_MARKER, `${RAW_UPLOAD_MARKER}fl_attachment/`) : fileUrl
}

/**
 * Formats a byte count as a short human-readable size ("820 KB", "1.4 MB").
 *
 * @param bytes the size in bytes
 */
export function formatFileSize(bytes: number): string {
  if (bytes >= BYTES_PER_MB) return `${(bytes / BYTES_PER_MB).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / BYTES_PER_KB))} KB`
}

/**
 * Labels a statement's period, e.g. "Tháng 11/2026" or "Cả năm 2026".
 *
 * @param t the translation function
 * @param year the period year
 * @param month the period month, or null for the whole year
 */
export function periodLabel(t: TFunction, year: number, month: number | null): string {
  return month === null ? t("statements.periodYear", { year }) : t("statements.periodMonth", { month, year })
}

/**
 * Groups statements (already ordered newest first) by period, keeping that order.
 *
 * @param statements the statements to group
 */
export function groupByPeriod(
  statements: Statement[],
): { key: string; year: number; month: number | null; items: Statement[] }[] {
  const groups: { key: string; year: number; month: number | null; items: Statement[] }[] = []
  for (const statement of statements) {
    const key = `${statement.periodYear}-${statement.periodMonth ?? "all"}`
    const last = groups[groups.length - 1]
    if (last && last.key === key) last.items.push(statement)
    else groups.push({ key, year: statement.periodYear, month: statement.periodMonth, items: [statement] })
  }
  return groups
}

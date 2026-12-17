// Two-digit day and month so dates stacked in one column line up (09/12/2026, never 9/12/2026).
const DATE_OPTIONS: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" }

/**
 * Formats an ISO timestamp as a padded day/month/year date in the UI language.
 *
 * @param iso ISO-8601 timestamp or date string
 * @param lang i18n language code; English uses en-GB so both locales read day/month/year
 * @returns the formatted date, e.g. 09/12/2026
 */
export function formatDate(iso: string, lang = "vi"): string {
  return new Date(iso).toLocaleDateString(lang.startsWith("en") ? "en-GB" : "vi-VN", DATE_OPTIONS)
}

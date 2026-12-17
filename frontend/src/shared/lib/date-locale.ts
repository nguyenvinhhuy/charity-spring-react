import type { Locale } from "date-fns"
import { enUS, vi } from "date-fns/locale"

/**
 * Picks the date-fns locale matching the UI language, falling back to Vietnamese.
 *
 * @param lang i18n language code
 * @returns the date-fns locale for month and weekday names
 */
export function dateFnsLocale(lang: string): Locale {
  return lang.startsWith("en") ? enUS : vi
}

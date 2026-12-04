const MS_PER_DAY = 86_400_000

/**
 * Counts the whole days left until a campaign's end date, or null when it has none or has already passed.
 *
 * @param endDate the ISO end date (yyyy-MM-dd), if any
 */
export function daysLeft(endDate: string | null): number | null {
  if (!endDate) return null
  const end = new Date(`${endDate}T23:59:59`)
  const days = Math.ceil((end.getTime() - Date.now()) / MS_PER_DAY)
  return days >= 0 ? days : null
}

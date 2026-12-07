/**
 * Parse an interaction `date` value into a local-time Date at midnight.
 *
 * The value may be a date-only string ("YYYY-MM-DD") or — since the
 * interactions.date column was widened from `date` to `timestamptz`
 * (migration 0001) — a full ISO timestamp ("YYYY-MM-DDTHH:MM:SS+00:00").
 * Earlier code did `dateString.split('-')` which turned the timestamp's
 * day part into "17T00:00:00+00:00" → NaN → "Invalid Date".
 *
 * We take only the leading YYYY-MM-DD and construct in local time so a
 * UTC-midnight value does not render as the previous day in negative-offset
 * timezones.
 */
export function parseInteractionDate(dateString: string): Date {
  const [year, month, day] = dateString.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

// Keyed by [todayString, dateString] so the cache never serves stale relative labels.
const relativeLabelCache = new Map<string, string>()

/**
 * Relative label for an interaction date: "Today", "Yesterday", a weekday
 * within the last week, "Mar 4" this year, or "Mar 4, 2025" otherwise.
 */
export function formatInteractionDate(dateString: string, today: Date = new Date()): string {
  const cacheKey = `${today.toDateString()}|${dateString}`
  const cached = relativeLabelCache.get(cacheKey)
  if (cached !== undefined) return cached

  const date = parseInteractionDate(dateString)
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  let formatted: string
  if (date.toDateString() === today.toDateString()) {
    formatted = 'Today'
  } else if (date.toDateString() === yesterday.toDateString()) {
    formatted = 'Yesterday'
  } else {
    const diffDays = Math.ceil((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays <= 7) {
      formatted = date.toLocaleDateString('en-US', { weekday: 'long' })
    } else if (date.getFullYear() === today.getFullYear()) {
      formatted = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    } else {
      formatted = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    }
  }

  relativeLabelCache.set(cacheKey, formatted)
  return formatted
}

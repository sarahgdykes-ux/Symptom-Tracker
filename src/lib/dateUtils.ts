// Date helpers that work in the user's local time.
//
// Symptom dates are stored as plain "YYYY-MM-DD" strings. `new Date('2026-12-09')`
// parses that as midnight UTC, which shifts the day (and weekday) for anyone west
// of UTC, and `toISOString()` turns a local evening into tomorrow's date. These
// helpers avoid both problems by always working with local calendar dates.

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** Format a Date as a local "YYYY-MM-DD" string. */
export function formatLocalDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Today's date in local time as "YYYY-MM-DD". */
export function todayLocalISO(): string {
  return formatLocalDate(new Date())
}

/** Parse a "YYYY-MM-DD" string as a local calendar date (midnight local time). */
export function parseLocalDate(value: string): Date {
  const match = ISO_DATE.exec(value)
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  return new Date(value)
}

/**
 * Normalise a user-supplied date (e.g. from a CSV) to "YYYY-MM-DD".
 * Returns null if the value can't be understood as a real date.
 */
export function normalizeDateInput(value: string): string | null {
  const trimmed = value.trim()
  const match = ISO_DATE.exec(trimmed)
  if (match) {
    const date = parseLocalDate(trimmed)
    // Reject impossible dates such as 2026-02-31
    if (formatLocalDate(date) !== trimmed) return null
    return trimmed
  }
  const parsed = new Date(trimmed)
  if (isNaN(parsed.getTime())) return null
  return formatLocalDate(parsed)
}

/** Local date `days` days before today, as "YYYY-MM-DD". */
export function daysAgoLocalISO(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return formatLocalDate(date)
}

interface Dated {
  date: string
  created_at?: string
}

/** Sort newest first: by date, then by when the entry was created. Returns a new array. */
export function sortNewestFirst<T extends Dated>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    const ca = a.created_at ?? ''
    const cb = b.created_at ?? ''
    if (ca === cb) return 0
    return ca < cb ? 1 : -1
  })
}

/** Sort oldest first. Returns a new array. */
export function sortOldestFirst<T extends Dated>(items: T[]): T[] {
  return sortNewestFirst(items).reverse()
}

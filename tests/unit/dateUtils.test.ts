import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  daysAgoLocalISO,
  formatLocalDate,
  normalizeDateInput,
  parseLocalDate,
  sortNewestFirst,
  sortOldestFirst,
  todayLocalISO,
} from '@/lib/dateUtils'

afterEach(() => {
  vi.useRealTimers()
})

describe('todayLocalISO', () => {
  it('gives the local date late in the evening, not tomorrow', () => {
    vi.useFakeTimers()
    // 9pm on Dec 9 local time is already Dec 10 in UTC
    vi.setSystemTime(new Date(2026, 11, 9, 21, 0))
    expect(todayLocalISO()).toBe('2026-12-09')
  })
})

describe('parseLocalDate', () => {
  it('reads YYYY-MM-DD as a local calendar date', () => {
    const date = parseLocalDate('2026-12-09')
    expect(date.getFullYear()).toBe(2026)
    expect(date.getMonth()).toBe(11)
    expect(date.getDate()).toBe(9)
    // 9 December 2026 is a Wednesday
    expect(date.getDay()).toBe(3)
  })
})

describe('formatLocalDate', () => {
  it('pads months and days', () => {
    expect(formatLocalDate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('normalizeDateInput', () => {
  it('keeps a valid ISO date as it is', () => {
    expect(normalizeDateInput('2026-12-09')).toBe('2026-12-09')
  })

  it('converts other date formats to YYYY-MM-DD', () => {
    expect(normalizeDateInput('12/9/2026')).toBe('2026-12-09')
  })

  it('trims spaces', () => {
    expect(normalizeDateInput('  2026-12-09 ')).toBe('2026-12-09')
  })

  it('rejects impossible and unreadable dates', () => {
    expect(normalizeDateInput('2026-02-31')).toBeNull()
    expect(normalizeDateInput('not a date')).toBeNull()
    expect(normalizeDateInput('')).toBeNull()
  })
})

describe('daysAgoLocalISO', () => {
  it('counts back across a month boundary', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 2, 2, 10, 0))
    expect(daysAgoLocalISO(2)).toBe('2026-02-28')
  })
})

describe('sorting', () => {
  const entries = [
    { date: '2026-12-01', created_at: '2026-12-01T08:00:00Z' },
    { date: '2026-12-09', created_at: '2026-12-09T08:00:00Z' },
    { date: '2026-12-09', created_at: '2026-12-09T20:00:00Z' },
  ]

  it('sorts newest first, using creation time for entries on the same day', () => {
    const sorted = sortNewestFirst(entries)
    expect(sorted.map(e => e.created_at)).toEqual([
      '2026-12-09T20:00:00Z',
      '2026-12-09T08:00:00Z',
      '2026-12-01T08:00:00Z',
    ])
  })

  it('sorts oldest first', () => {
    expect(sortOldestFirst(entries)[0].date).toBe('2026-12-01')
  })

  it('does not change the original list', () => {
    const copy = [...entries]
    sortNewestFirst(entries)
    expect(entries).toEqual(copy)
  })
})

import { describe, expect, it } from 'vitest'
import { getDoctorVisitSummary, getPatternInsights } from '@/lib/analysis'
import { formatLocalDate } from '@/lib/dateUtils'

// 20 days of entries ending 2026-12-08. The 10 most recent are Extreme (5), the
// 10 earlier ones Very mild (1). Headache entries come with 5h sleep, Fatigue with 8h.
function worseningEntries() {
  const entries = []
  for (let daysBefore = 20; daysBefore >= 1; daysBefore--) {
    const date = formatLocalDate(new Date(2026, 11, 9 - daysBefore))
    entries.push({
      date,
      created_at: `${date}T12:00:00Z`,
      symptom: daysBefore % 2 ? 'Headache' : 'Fatigue',
      severity: daysBefore <= 10 ? 5 : 1,
      sleep_hours: daysBefore % 2 ? 5 : 8,
    })
  }
  return entries
}

function textOf(result: ReturnType<typeof getPatternInsights>): string {
  if ('error' in result) throw new Error(result.error)
  return result.text
}

describe('getPatternInsights', () => {
  it('reports no data for an empty list', () => {
    const result = getPatternInsights([])
    expect(result).toEqual(expect.objectContaining({ hasData: false }))
  })

  it('says severity increased when recent entries are worse', () => {
    expect(textOf(getPatternInsights(worseningEntries()))).toContain('severity has increased')
  })

  it('gives the same result whatever order the entries arrive in', () => {
    const entries = worseningEntries()
    expect(getPatternInsights([...entries].reverse())).toEqual(getPatternInsights(entries))
  })

  it('compares low-sleep shares when there is a clear difference', () => {
    const text = textOf(getPatternInsights(worseningEntries()))
    expect(text).toMatch(/100% of your "Headache" entries were logged with less than 6 hours of sleep, compared with 0% of your other entries/)
    expect(text).toContain('not proof')
  })

  it('does not mention sleep differences when there are none', () => {
    const entries = worseningEntries().map(e => ({ ...e, sleep_hours: 7 }))
    expect(textOf(getPatternInsights(entries))).not.toContain('less than 6 hours')
  })

  it('does not name a weekday when two days are tied', () => {
    // 2026-12-07 is a Monday and 2026-12-08 a Tuesday: two entries each
    const entries = [
      { date: '2026-12-07', symptom: 'A', severity: 2 },
      { date: '2026-12-07', symptom: 'A', severity: 2 },
      { date: '2026-12-08', symptom: 'A', severity: 2 },
      { date: '2026-12-08', symptom: 'A', severity: 2 },
    ]
    expect(textOf(getPatternInsights(entries))).not.toMatch(/more symptoms on/)
  })

  it('names the weekday that clearly leads', () => {
    const entries = [
      { date: '2026-12-07', symptom: 'A', severity: 2 },
      { date: '2026-11-30', symptom: 'A', severity: 2 },
      { date: '2026-12-08', symptom: 'A', severity: 2 },
    ]
    expect(textOf(getPatternInsights(entries))).toContain('more symptoms on Mondays')
  })
})

describe('getDoctorVisitSummary', () => {
  it('lists the newest entry as the most recent', () => {
    const result = getDoctorVisitSummary(worseningEntries(), '2026-12-09')
    expect(textOf(result)).toContain('**Most Recent Entry:** 2026-12-08')
  })

  it('labels which sections cover 30 days and which cover everything', () => {
    const text = textOf(getDoctorVisitSummary(worseningEntries(), '2026-12-09'))
    expect(text).toContain('## Timeline Analysis (Last 30 Days)')
    expect(text).toContain('## Relevant Context Factors (All Entries)')
  })

  it('explains, instead of printing NaN, when nothing was logged in the last 30 days', () => {
    const text = textOf(getDoctorVisitSummary([{ date: '2026-01-05', symptom: 'Nausea', severity: 3 }], '2026-12-09'))
    expect(text).not.toContain('NaN')
    expect(text).toContain('No symptoms were logged in the last 30 days')
  })

  it('reports no data for an empty list', () => {
    expect(getDoctorVisitSummary([], '2026-12-09')).toEqual(expect.objectContaining({ hasData: false }))
  })
})

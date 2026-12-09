import { describe, expect, it } from 'vitest'
import { MAX_SYMPTOMS_PER_REQUEST, parseSymptomsInput } from '@/lib/symptomInput'

describe('parseSymptomsInput', () => {
  it('rejects anything that is not a list', () => {
    expect(parseSymptomsInput('nope')).toHaveProperty('error')
    expect(parseSymptomsInput({})).toHaveProperty('error')
  })

  it('rejects lists that are too long', () => {
    const tooMany = Array.from({ length: MAX_SYMPTOMS_PER_REQUEST + 1 }, () => ({}))
    expect(parseSymptomsInput(tooMany)).toHaveProperty('error')
  })

  it('drops entries with a bad date, name or severity', () => {
    const result = parseSymptomsInput([
      { date: '2026-12-01', symptom: 'Headache', severity: 3 },
      { date: 'yesterday', symptom: 'Headache', severity: 3 },
      { date: '2026-12-01', symptom: '   ', severity: 3 },
      { date: '2026-12-01', symptom: 'Headache', severity: 9 },
      { date: '2026-12-01', symptom: 'Headache', severity: 2.5 },
      null,
    ])
    if (!('symptoms' in result)) throw new Error(result.error)
    expect(result.symptoms).toHaveLength(1)
  })

  it('keeps 0 hours of sleep and ignores impossible sleep values', () => {
    const result = parseSymptomsInput([
      { date: '2026-12-01', symptom: 'A', severity: 2, sleep_hours: 0 },
      { date: '2026-12-02', symptom: 'B', severity: 2, sleep_hours: 30 },
      { date: '2026-12-03', symptom: 'C', severity: 2, sleep_hours: '' },
    ])
    if (!('symptoms' in result)) throw new Error(result.error)
    const byName = Object.fromEntries(result.symptoms.map(s => [s.symptom, s.sleep_hours]))
    expect(byName).toEqual({ A: 0, B: undefined, C: undefined })
  })

  it('returns entries newest first', () => {
    const result = parseSymptomsInput([
      { date: '2026-11-01', symptom: 'Old', severity: 1 },
      { date: '2026-12-01', symptom: 'New', severity: 1 },
    ])
    if (!('symptoms' in result)) throw new Error(result.error)
    expect(result.symptoms.map(s => s.symptom)).toEqual(['New', 'Old'])
  })
})

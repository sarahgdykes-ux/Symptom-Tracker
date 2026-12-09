import { describe, expect, it } from 'vitest'
import { exportToCSV, parseCSV, validateCSVStructure } from '@/lib/csvUtils'
import { Symptom } from '@/types/symptom'

function symptom(overrides: Partial<Symptom> = {}): Symptom {
  return {
    id: '1',
    user_id: 'u',
    date: '2026-12-09',
    symptom: 'Headache',
    severity: 3,
    created_at: '2026-12-09T12:00:00Z',
    updated_at: '2026-12-09T12:00:00Z',
    ...overrides,
  }
}

describe('exportToCSV', () => {
  it('escapes cells that spreadsheets would run as formulas', () => {
    const csv = exportToCSV([symptom({ notes: '=HYPERLINK("http://example.com")' })])
    expect(csv).toContain(`"'=HYPERLINK(""http://example.com"")"`)
  })

  it('keeps 0 hours of sleep', () => {
    const csv = exportToCSV([symptom({ sleep_hours: 0 })])
    const [header, row] = csv.split(/\r?\n/)
    const sleepIndex = header.split(',').indexOf('sleep_hours')
    expect(row.split(',')[sleepIndex]).toBe('0')
  })
})

describe('parseCSV', () => {
  it('reads back what exportToCSV writes, including escaped formulas', async () => {
    const original = symptom({ notes: '=1+1', sleep_hours: 0, medication: 'Ibuprofen' })
    const { data, errors } = await parseCSV(exportToCSV([original]))
    expect(errors).toEqual([])
    expect(data).toEqual([
      expect.objectContaining({ date: '2026-12-09', symptom: 'Headache', severity: 3, notes: '=1+1', sleep_hours: 0, medication: 'Ibuprofen' }),
    ])
  })

  it('matches headers regardless of capitals, spaces or an Excel byte-order mark', async () => {
    const { data, errors } = await parseCSV('﻿Date, Symptom ,SEVERITY\n2026-12-09,Nausea,2\n')
    expect(errors).toEqual([])
    expect(data).toEqual([expect.objectContaining({ date: '2026-12-09', symptom: 'Nausea', severity: 2 })])
  })

  it('stores other date formats as YYYY-MM-DD', async () => {
    const { data } = await parseCSV('date,symptom,severity\n12/9/2026,Nausea,2\n')
    expect(data[0].date).toBe('2026-12-09')
  })

  it('reports bad rows with spreadsheet row numbers and keeps the good ones', async () => {
    const csv = [
      'date,symptom,severity,sleep_hours',
      '2026-12-09,Good,2,7',
      '2026-12-09,BadSeverity,7,',
      'not-a-date,BadDate,2,',
      '2026-12-09,BadSleep,2,30',
      '2026-12-09,,2,',
    ].join('\n')
    const { data, errors } = await parseCSV(csv)
    expect(data.map(d => d.symptom)).toEqual(['Good'])
    expect(errors).toEqual([
      expect.stringContaining('Row 3: Invalid severity'),
      expect.stringContaining('Row 4: Invalid date'),
      expect.stringContaining('Row 5: Invalid sleep hours'),
      expect.stringContaining('Row 6: Missing required fields'),
    ])
  })
})

describe('validateCSVStructure', () => {
  it('accepts a file with the required headers', () => {
    expect(validateCSVStructure('date,symptom,severity\n2026-12-09,A,1')).toEqual({ valid: true })
  })

  it('names a missing required header', () => {
    expect(validateCSVStructure('date,symptom\n2026-12-09,A')).toEqual({
      valid: false,
      error: 'Missing required header: severity',
    })
  })

  it('needs at least one data row', () => {
    expect(validateCSVStructure('date,symptom,severity\n').valid).toBe(false)
  })
})

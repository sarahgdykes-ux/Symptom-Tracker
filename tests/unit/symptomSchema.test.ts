import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptySymptomForm, symptomToFormValues, validateSymptomForm, SymptomFormValues } from '@/lib/symptomSchema'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 9, 21, 0))
})

afterEach(() => {
  vi.useRealTimers()
})

function form(overrides: Partial<SymptomFormValues> = {}): SymptomFormValues {
  return { ...emptySymptomForm('2026-12-09'), symptom: 'Headache', ...overrides }
}

describe('validateSymptomForm', () => {
  it('accepts a minimal entry and leaves optional fields unrecorded', () => {
    const result = validateSymptomForm(form())
    expect(result).toEqual({
      success: true,
      data: expect.objectContaining({ date: '2026-12-09', symptom: 'Headache', severity: 3, notes: undefined, sleep_hours: undefined }),
    })
  })

  it('trims text and turns sleep hours into a number, keeping 0', () => {
    const result = validateSymptomForm(form({ symptom: '  Nausea  ', sleep_hours: '0', medication: ' Ibuprofen ' }))
    if (!result.success) throw new Error(JSON.stringify(result.errors))
    expect(result.data.symptom).toBe('Nausea')
    expect(result.data.sleep_hours).toBe(0)
    expect(result.data.medication).toBe('Ibuprofen')
  })

  it('requires a symptom', () => {
    expect(validateSymptomForm(form({ symptom: '   ' }))).toEqual({
      success: false,
      errors: { symptom: 'Enter a symptom' },
    })
  })

  it('rejects future dates, using the local date late in the evening', () => {
    // Still Dec 9 locally at 9pm, so today is fine and tomorrow is not
    expect(validateSymptomForm(form({ date: '2026-12-09' })).success).toBe(true)
    expect(validateSymptomForm(form({ date: '2026-12-10' }))).toEqual({
      success: false,
      errors: { date: "The date can't be in the future" },
    })
  })

  it('rejects impossible dates', () => {
    const result = validateSymptomForm(form({ date: '2026-02-31' }))
    expect(result.success).toBe(false)
    if (!result.success) expect(result.errors.date).toBe('Enter a real date')
  })

  it('rejects sleep hours outside 0 to 24', () => {
    for (const sleep_hours of ['25', '-1', 'abc']) {
      const result = validateSymptomForm(form({ sleep_hours }))
      expect(result.success).toBe(false)
      if (!result.success) expect(result.errors.sleep_hours).toBe('Sleep hours must be a number from 0 to 24')
    }
  })

  it('rejects text that is too long', () => {
    const result = validateSymptomForm(form({ notes: 'x'.repeat(2001) }))
    expect(result.success).toBe(false)
    if (!result.success) expect(result.errors.notes).toBe('Notes must be 2000 characters or fewer')
  })

  it('rejects a severity outside 1 to 5', () => {
    expect(validateSymptomForm(form({ severity: 6 })).success).toBe(false)
  })
})

describe('symptomToFormValues', () => {
  it('fills the form from a saved entry, keeping 0 hours of sleep', () => {
    const values = symptomToFormValues({
      id: '1', user_id: 'u', date: '2026-12-01', symptom: 'Fatigue', severity: 4,
      sleep_hours: 0, created_at: '', updated_at: '',
    })
    expect(values).toEqual(expect.objectContaining({ symptom: 'Fatigue', severity: 4, sleep_hours: '0', notes: '' }))
  })
})

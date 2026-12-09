// Validation for symptom lists sent to the analysis API routes.

import { normalizeDateInput, sortNewestFirst } from '@/lib/dateUtils'

/** Upper limit on entries per request, to keep the routes from being used to burn CPU. */
export const MAX_SYMPTOMS_PER_REQUEST = 5000

export interface AnalysisSymptom {
  date: string
  created_at?: string
  symptom: string
  severity: number
  medication?: string
  dosage?: string
  time_of_day?: string
  sleep_hours?: number
  mood?: string
}

const optionalString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim().slice(0, 500) : undefined

/**
 * Keep only well-formed entries and the fields the analysis uses, sorted newest first.
 * Returns an error message instead if the input isn't a usable list.
 */
export function parseSymptomsInput(input: unknown): { symptoms: AnalysisSymptom[] } | { error: string } {
  if (!Array.isArray(input)) {
    return { error: 'Symptoms data must be a list' }
  }
  if (input.length > MAX_SYMPTOMS_PER_REQUEST) {
    return { error: `Too many entries (maximum ${MAX_SYMPTOMS_PER_REQUEST})` }
  }

  const symptoms: AnalysisSymptom[] = []
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue
    const s = raw as Record<string, unknown>
    const date = typeof s.date === 'string' ? normalizeDateInput(s.date) : null
    const name = optionalString(s.symptom)
    const severity = Number(s.severity)
    if (!date || !name || !Number.isInteger(severity) || severity < 1 || severity > 5) continue

    const sleep = s.sleep_hours === null || s.sleep_hours === undefined || s.sleep_hours === ''
      ? undefined
      : Number(s.sleep_hours)

    symptoms.push({
      date,
      created_at: typeof s.created_at === 'string' ? s.created_at : undefined,
      symptom: name,
      severity,
      medication: optionalString(s.medication),
      dosage: optionalString(s.dosage),
      time_of_day: optionalString(s.time_of_day),
      sleep_hours: sleep !== undefined && Number.isFinite(sleep) && sleep >= 0 && sleep <= 24 ? sleep : undefined,
      mood: optionalString(s.mood),
    })
  }

  return { symptoms: sortNewestFirst(symptoms) }
}

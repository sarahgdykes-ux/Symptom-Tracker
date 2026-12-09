// Validation rules for the symptom form (used by both Log Symptom and Edit Symptom).

import { z } from 'zod'
import { normalizeDateInput, todayLocalISO } from '@/lib/dateUtils'
import { DEFAULT_SEVERITY, Symptom, SymptomFormData } from '@/types/symptom'

/** What the form holds while someone is typing: text fields stay as strings. */
export interface SymptomFormValues {
  date: string
  symptom: string
  severity: number
  notes: string
  medication: string
  dosage: string
  time_of_day: string
  sleep_hours: string
  mood: string
  weather: string
  location: string
  meals: string
}

export type SymptomFormField = keyof SymptomFormValues
export type SymptomFormErrors = Partial<Record<SymptomFormField, string>>

export const MAX_LENGTHS = {
  symptom: 100,
  notes: 2000,
  medication: 200,
  dosage: 100,
  time_of_day: 50,
  mood: 50,
  weather: 50,
  location: 200,
  meals: 500,
} as const

/** A blank form for a new entry on `today` ("YYYY-MM-DD"). */
export function emptySymptomForm(today: string): SymptomFormValues {
  return {
    date: today,
    symptom: '',
    severity: DEFAULT_SEVERITY,
    notes: '',
    medication: '',
    dosage: '',
    time_of_day: '',
    sleep_hours: '',
    mood: '',
    weather: '',
    location: '',
    meals: '',
  }
}

/** Form values for editing an existing entry. */
export function symptomToFormValues(symptom: Symptom): SymptomFormValues {
  return {
    date: symptom.date,
    symptom: symptom.symptom,
    severity: symptom.severity,
    notes: symptom.notes ?? '',
    medication: symptom.medication ?? '',
    dosage: symptom.dosage ?? '',
    time_of_day: symptom.time_of_day ?? '',
    sleep_hours: symptom.sleep_hours == null ? '' : String(symptom.sleep_hours),
    mood: symptom.mood ?? '',
    weather: symptom.weather ?? '',
    location: symptom.location ?? '',
    meals: symptom.meals ?? '',
  }
}

// Optional text: trimmed, length-limited, and stored as "not recorded" when empty
const optionalText = (label: string, max: number) =>
  z.string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer`)
    .transform(value => (value === '' ? undefined : value))

const symptomFormSchema = z.object({
  date: z.string()
    .trim()
    .min(1, 'Enter a date')
    .refine(value => normalizeDateInput(value) === value, 'Enter a real date')
    .refine(value => value <= todayLocalISO(), "The date can't be in the future"),
  symptom: z.string()
    .trim()
    .min(1, 'Enter a symptom')
    .max(MAX_LENGTHS.symptom, `Symptom must be ${MAX_LENGTHS.symptom} characters or fewer`),
  severity: z.number()
    .int('Choose a severity')
    .min(1, 'Choose a severity')
    .max(5, 'Choose a severity'),
  notes: optionalText('Notes', MAX_LENGTHS.notes),
  medication: optionalText('Medication', MAX_LENGTHS.medication),
  dosage: optionalText('Dosage', MAX_LENGTHS.dosage),
  time_of_day: optionalText('Time of day', MAX_LENGTHS.time_of_day),
  sleep_hours: z.string()
    .trim()
    .refine(
      value => value === '' || (/^\d+(\.\d+)?$/.test(value) && Number(value) <= 24),
      'Sleep hours must be a number from 0 to 24',
    )
    .transform(value => (value === '' ? undefined : Number(value))),
  mood: optionalText('Mood', MAX_LENGTHS.mood),
  weather: optionalText('Weather', MAX_LENGTHS.weather),
  location: optionalText('Location', MAX_LENGTHS.location),
  meals: optionalText('Meals', MAX_LENGTHS.meals),
})

export type SymptomFormResult =
  | { success: true; data: SymptomFormData }
  | { success: false; errors: SymptomFormErrors }

/** Check the form. On success returns cleaned data; otherwise one message per field. */
export function validateSymptomForm(values: SymptomFormValues): SymptomFormResult {
  const result = symptomFormSchema.safeParse(values)
  if (result.success) {
    return { success: true, data: result.data }
  }

  const errors: SymptomFormErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0] as SymptomFormField | undefined
    if (field && !errors[field]) {
      errors[field] = issue.message
    }
  }
  return { success: false, errors }
}

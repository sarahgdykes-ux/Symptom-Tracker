// Turning cleaned symptom data into rows for the Supabase "symptoms" table.

import { SymptomFormData } from '@/types/symptom'

/** The editable columns of a symptoms row; empty optional fields become null. */
export function toSymptomColumns(data: SymptomFormData) {
  return {
    date: data.date,
    symptom: data.symptom,
    severity: data.severity,
    notes: data.notes ?? null,
    medication: data.medication ?? null,
    dosage: data.dosage ?? null,
    time_of_day: data.time_of_day ?? null,
    // ?? keeps 0 hours of sleep; only "not recorded" becomes null
    sleep_hours: data.sleep_hours ?? null,
    mood: data.mood ?? null,
    weather: data.weather ?? null,
    location: data.location ?? null,
    meals: data.meals ?? null,
  }
}

/** A full row to insert for `userId`. */
export function toSymptomRow(data: SymptomFormData, userId: string) {
  return { user_id: userId, ...toSymptomColumns(data) }
}

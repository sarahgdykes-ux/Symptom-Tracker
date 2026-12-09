export interface Symptom {
  id: string
  user_id: string
  date: string
  symptom: string
  severity: number
  notes?: string
  medication?: string
  dosage?: string
  time_of_day?: string
  sleep_hours?: number
  mood?: string
  weather?: string
  location?: string
  meals?: string
  created_at: string
  updated_at: string
}

export interface SymptomFormData {
  date: string
  symptom: string
  severity: number
  notes?: string
  medication?: string
  dosage?: string
  time_of_day?: string
  sleep_hours?: number
  mood?: string
  weather?: string
  location?: string
  meals?: string
}

// Balanced 1-5 scale: the middle value (and the form default) is Moderate
export const SEVERITY_LEVELS = [
  { value: 1, label: 'Very mild' },
  { value: 2, label: 'Mild' },
  { value: 3, label: 'Moderate' },
  { value: 4, label: 'Severe' },
  { value: 5, label: 'Extreme' },
]

/** Default severity for a new entry (Moderate). */
export const DEFAULT_SEVERITY = 3

/** Ratings at or above this (Severe, Extreme) show a note about getting help. */
export const SEVERE_THRESHOLD = 4

export const TIME_OF_DAY_OPTIONS = [
  'Morning',
  'Afternoon',
  'Evening',
  'Night',
]

export const MOOD_OPTIONS = [
  'Excellent',
  'Good',
  'Fair',
  'Poor',
  'Terrible',
]

export const WEATHER_OPTIONS = [
  'Sunny',
  'Cloudy',
  'Rainy',
  'Snowy',
  'Windy',
  'Humid',
  'Dry',
]
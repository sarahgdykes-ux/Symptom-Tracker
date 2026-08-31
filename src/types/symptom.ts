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

export const SEVERITY_LEVELS = [
  { value: 1, label: 'Mild' },
  { value: 2, label: 'Moderate' },
  { value: 3, label: 'Severe' },
  { value: 4, label: 'Very severe' },
  { value: 5, label: 'Extreme' },
]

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
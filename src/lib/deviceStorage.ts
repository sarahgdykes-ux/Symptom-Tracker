// On-device storage: symptom entries kept in this browser's localStorage.
//
// The storage keys below still say "demo" because this feature began as a demo
// mode. Don't rename them: entries people have already saved live under these keys.

import { formatLocalDate } from '@/lib/dateUtils'

const DEVICE_MODE_KEY = 'symptom_tracker_demo_mode'
export const DEVICE_USER_KEY = 'symptom_tracker_demo_user'
const DEVICE_SYMPTOMS_KEY = 'symptom_tracker_demo_symptoms'

// Fired on the window whenever on-device mode or user changes, so React can
// subscribe with useSyncExternalStore. (The browser's own "storage" event only
// fires in other tabs.)
export const DEVICE_CHANGE_EVENT = 'symptom-tracker-device-change'

function notifyDeviceChange(): void {
  window.dispatchEvent(new Event(DEVICE_CHANGE_EVENT))
}

/** Subscribe to on-device mode changes from this tab and other tabs. */
export function subscribeToDeviceChanges(onChange: () => void): () => void {
  window.addEventListener(DEVICE_CHANGE_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(DEVICE_CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

export interface DeviceUser {
  id: string
  email: string
  name: string
}

export interface DeviceSymptom {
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

export function isDeviceModeOn(): boolean {
  if (typeof window === 'undefined') return false
  return localStorage.getItem(DEVICE_MODE_KEY) === 'true'
}

export function setDeviceModeOn(enabled: boolean): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(DEVICE_MODE_KEY, enabled.toString())
  notifyDeviceChange()
}

export function getDeviceUser(): DeviceUser | null {
  if (typeof window === 'undefined') return null
  return readJSON<DeviceUser | null>(DEVICE_USER_KEY, null)
}

export function setDeviceUser(user: DeviceUser): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(DEVICE_USER_KEY, JSON.stringify(user))
  notifyDeviceChange()
}

export function clearDeviceUser(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(DEVICE_USER_KEY)
  notifyDeviceChange()
}

export function getStoredDeviceSymptoms(): DeviceSymptom[] {
  if (typeof window === 'undefined') return []
  const symptoms = readJSON<DeviceSymptom[]>(DEVICE_SYMPTOMS_KEY, [])
  return Array.isArray(symptoms) ? symptoms : []
}

export function setStoredDeviceSymptoms(symptoms: DeviceSymptom[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(DEVICE_SYMPTOMS_KEY, JSON.stringify(symptoms))
}

export function addDeviceSymptom(symptom: Omit<DeviceSymptom, 'id' | 'created_at' | 'updated_at'>): DeviceSymptom {
  const symptoms = getStoredDeviceSymptoms()
  const newSymptom: DeviceSymptom = {
    ...symptom,
    id: generateId(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  symptoms.push(newSymptom)
  setStoredDeviceSymptoms(symptoms)
  return newSymptom
}

export function updateDeviceSymptom(id: string, updates: Partial<DeviceSymptom>): DeviceSymptom | null {
  const symptoms = getStoredDeviceSymptoms()
  const index = symptoms.findIndex(s => s.id === id)
  if (index === -1) return null
  
  symptoms[index] = {
    ...symptoms[index],
    ...updates,
    updated_at: new Date().toISOString(),
  }
  setStoredDeviceSymptoms(symptoms)
  return symptoms[index]
}

export function deleteDeviceSymptom(id: string): boolean {
  const symptoms = getStoredDeviceSymptoms()
  const filtered = symptoms.filter(s => s.id !== id)
  if (filtered.length === symptoms.length) return false
  setStoredDeviceSymptoms(filtered)
  return true
}

export function generateDeviceSampleSymptoms(userId: string): DeviceSymptom[] {
  const symptoms: DeviceSymptom[] = []
  const today = new Date()
  
  const sampleSymptoms = [
    { name: 'Headache', baseSeverity: 3 },
    { name: 'Fatigue', baseSeverity: 2 },
    { name: 'Nausea', baseSeverity: 3 },
    { name: 'Back pain', baseSeverity: 4 },
    { name: 'Joint pain', baseSeverity: 2 },
  ]

  const medications = ['Ibuprofen', 'Acetaminophen', 'Aspirin', 'None']
  const dosages = ['200mg', '500mg', '325mg', '']
  const timeOfDay = ['Morning', 'Afternoon', 'Evening', 'Night']
  const moods = ['Excellent', 'Good', 'Fair', 'Poor', 'Terrible']
  const weather = ['Sunny', 'Cloudy', 'Rainy', 'Windy']
  const locations = ['Home', 'Office', 'Gym', 'Outside']

  // Generate 30 days of sample data
  for (let i = 0; i < 30; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    const dateStr = formatLocalDate(date)

    // Generate 1-3 symptoms per day
    const dailySymptomCount = Math.floor(Math.random() * 3) + 1
    
    for (let j = 0; j < dailySymptomCount; j++) {
      const symptomType = sampleSymptoms[Math.floor(Math.random() * sampleSymptoms.length)]
      const severity = Math.min(5, Math.max(1, symptomType.baseSeverity + Math.floor(Math.random() * 3) - 1))
      
      const hasMedication = Math.random() > 0.5
      const medication = hasMedication ? medications[Math.floor(Math.random() * medications.length)] : undefined
      const dosage = hasMedication && medication !== 'None' ? dosages[Math.floor(Math.random() * dosages.length)] : undefined

      symptoms.push({
        id: generateId(),
        user_id: userId,
        date: dateStr,
        symptom: symptomType.name,
        severity: severity,
        notes: `Sample entry for ${symptomType.name} on ${dateStr}`,
        medication: medication !== 'None' ? medication : undefined,
        dosage: dosage,
        time_of_day: timeOfDay[Math.floor(Math.random() * timeOfDay.length)],
        sleep_hours: Math.round((Math.random() * 4 + 4) * 10) / 10,
        mood: moods[Math.floor(Math.random() * moods.length)],
        weather: weather[Math.floor(Math.random() * weather.length)],
        location: locations[Math.floor(Math.random() * locations.length)],
        meals: Math.random() > 0.5 ? 'Regular meals' : 'Light eating',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
    }
  }

  return symptoms
}

// Stored data can be missing or corrupted (e.g. edited by hand); never let that crash the app.
function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

export function clearDeviceStorage(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(DEVICE_USER_KEY)
  localStorage.removeItem(DEVICE_SYMPTOMS_KEY)
  localStorage.removeItem(DEVICE_MODE_KEY)
  notifyDeviceChange()
}
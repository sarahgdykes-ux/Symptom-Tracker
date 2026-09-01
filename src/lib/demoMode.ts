// Demo mode utilities for local storage based testing

const DEMO_MODE_KEY = 'symptom_tracker_demo_mode'
const DEMO_USER_KEY = 'symptom_tracker_demo_user'
const DEMO_SYMPTOMS_KEY = 'symptom_tracker_demo_symptoms'

export interface DemoUser {
  id: string
  email: string
  name: string
}

export interface DemoSymptom {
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

export function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false
  return localStorage.getItem(DEMO_MODE_KEY) === 'true'
}

export function setDemoMode(enabled: boolean): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(DEMO_MODE_KEY, enabled.toString())
}

export function getDemoUser(): DemoUser | null {
  if (typeof window === 'undefined') return null
  const user = localStorage.getItem(DEMO_USER_KEY)
  return user ? JSON.parse(user) : null
}

export function setDemoUser(user: DemoUser): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(DEMO_USER_KEY, JSON.stringify(user))
}

export function clearDemoUser(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(DEMO_USER_KEY)
}

export function getDemoSymptoms(): DemoSymptom[] {
  if (typeof window === 'undefined') return []
  const symptoms = localStorage.getItem(DEMO_SYMPTOMS_KEY)
  return symptoms ? JSON.parse(symptoms) : []
}

export function setDemoSymptoms(symptoms: DemoSymptom[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(DEMO_SYMPTOMS_KEY, JSON.stringify(symptoms))
}

export function addDemoSymptom(symptom: Omit<DemoSymptom, 'id' | 'created_at' | 'updated_at'>): DemoSymptom {
  const symptoms = getDemoSymptoms()
  const newSymptom: DemoSymptom = {
    ...symptom,
    id: generateId(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  symptoms.push(newSymptom)
  setDemoSymptoms(symptoms)
  return newSymptom
}

export function updateDemoSymptom(id: string, updates: Partial<DemoSymptom>): DemoSymptom | null {
  const symptoms = getDemoSymptoms()
  const index = symptoms.findIndex(s => s.id === id)
  if (index === -1) return null
  
  symptoms[index] = {
    ...symptoms[index],
    ...updates,
    updated_at: new Date().toISOString(),
  }
  setDemoSymptoms(symptoms)
  return symptoms[index]
}

export function deleteDemoSymptom(id: string): boolean {
  const symptoms = getDemoSymptoms()
  const filtered = symptoms.filter(s => s.id !== id)
  if (filtered.length === symptoms.length) return false
  setDemoSymptoms(filtered)
  return true
}

export function generateDemoSymptoms(userId: string): DemoSymptom[] {
  const symptoms: DemoSymptom[] = []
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
    const dateStr = date.toISOString().split('T')[0]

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

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

export function clearDemoData(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(DEMO_USER_KEY)
  localStorage.removeItem(DEMO_SYMPTOMS_KEY)
  localStorage.removeItem(DEMO_MODE_KEY)
}
import type { SupabaseClient } from '@supabase/supabase-js'
import { SymptomFormData } from '@/types/symptom'
import { formatLocalDate } from '@/lib/dateUtils'
import { toSymptomRow } from '@/lib/symptomRows'

export function generateSampleSymptoms(): SymptomFormData[] {
  const today = new Date()
  const symptoms: SymptomFormData[] = []
  
  const sampleSymptoms = [
    { name: 'Headache', baseSeverity: 3 },
    { name: 'Fatigue', baseSeverity: 2 },
    { name: 'Nausea', baseSeverity: 3 },
    { name: 'Back pain', baseSeverity: 4 },
    { name: 'Joint pain', baseSeverity: 2 },
    { name: 'Dizziness', baseSeverity: 2 },
    { name: 'Insomnia', baseSeverity: 3 },
    { name: 'Anxiety', baseSeverity: 2 },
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
        date: dateStr,
        symptom: symptomType.name,
        severity: severity,
        notes: `Sample entry for ${symptomType.name} on ${dateStr}`,
        medication: medication !== 'None' ? medication : undefined,
        dosage: dosage,
        time_of_day: timeOfDay[Math.floor(Math.random() * timeOfDay.length)],
        sleep_hours: Math.round((Math.random() * 4 + 4) * 10) / 10, // 4-8 hours
        mood: moods[Math.floor(Math.random() * moods.length)],
        weather: weather[Math.floor(Math.random() * weather.length)],
        location: locations[Math.floor(Math.random() * locations.length)],
        meals: Math.random() > 0.5 ? 'Regular meals' : 'Light eating',
      })
    }
  }

  return symptoms
}

// Call with the signed-in user's Supabase client so row-level security applies
export async function insertSampleData(userId: string, supabase: SupabaseClient) {
  const sampleSymptoms = generateSampleSymptoms()
  
  // One insert for the whole batch, so it either all goes in or none of it does
  const rows = sampleSymptoms.map(symptom => toSymptomRow(symptom, userId))

  const { error } = await supabase.from('symptoms').insert(rows)
  if (error) throw error

  return { total: rows.length }
}

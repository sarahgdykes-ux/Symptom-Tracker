import { SymptomFormData } from '@/types/symptom'

export function generateSampleSymptoms(userId: string): SymptomFormData[] {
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

export async function insertSampleData(userId: string, supabase: any) {
  const sampleSymptoms = generateSampleSymptoms(userId)
  
  const insertPromises = sampleSymptoms.map(async (symptom) => {
    const { error } = await supabase.from('symptoms').insert({
      user_id: userId,
      date: symptom.date,
      symptom: symptom.symptom,
      severity: symptom.severity,
      notes: symptom.notes || null,
      medication: symptom.medication || null,
      dosage: symptom.dosage || null,
      time_of_day: symptom.time_of_day || null,
      sleep_hours: symptom.sleep_hours || null,
      mood: symptom.mood || null,
      weather: symptom.weather || null,
      location: symptom.location || null,
      meals: symptom.meals || null,
    })
    return error
  })

  const results = await Promise.all(insertPromises)
  const failedInserts = results.filter(r => r !== null)
  
  return {
    total: sampleSymptoms.length,
    successful: sampleSymptoms.length - failedInserts.length,
    failed: failedInserts.length,
  }
}
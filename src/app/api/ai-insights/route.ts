import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 })
    }

    const { userId } = await request.json()

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 })
    }

    // Fetch user's symptoms
    const { data: symptoms, error: fetchError } = await supabase
      .from('symptoms')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })

    if (fetchError) {
      return NextResponse.json({ error: 'Failed to fetch symptoms' }, { status: 500 })
    }

    if (!symptoms || symptoms.length === 0) {
      return NextResponse.json({ 
        insights: 'No symptom data available for analysis. Please log some symptoms first.',
        hasData: false 
      })
    }

    // Analyze patterns locally (no AI hallucination risk)
    const insights = analyzeSymptomPatterns(symptoms)

    return NextResponse.json({ insights, hasData: true })

  } catch (error) {
    console.error('AI Insights error:', error)
    return NextResponse.json({ error: 'Failed to generate insights' }, { status: 500 })
  }
}

function analyzeSymptomPatterns(symptoms: any[]): string {
  const patterns: string[] = []

  // Calculate frequency
  const symptomFrequency: Record<string, number> = {}
  symptoms.forEach(s => {
    symptomFrequency[s.symptom] = (symptomFrequency[s.symptom] || 0) + 1
  })

  const sortedSymptoms = Object.entries(symptomFrequency)
    .sort((a, b) => b[1] - a[1])

  if (sortedSymptoms.length > 0) {
    const mostFrequent = sortedSymptoms[0]
    patterns.push(`Your records show that "${mostFrequent[0]}" was logged ${mostFrequent[1]} times, making it your most frequently reported symptom.`)
  }

  // Calculate average severity
  const severityBySymptom: Record<string, { total: number; count: number }> = {}
  symptoms.forEach(s => {
    if (!severityBySymptom[s.symptom]) {
      severityBySymptom[s.symptom] = { total: 0, count: 0 }
    }
    severityBySymptom[s.symptom].total += s.severity
    severityBySymptom[s.symptom].count += 1
  })

  const averageSeverities = Object.entries(severityBySymptom)
    .map(([name, data]) => ({ name, avg: data.total / data.count }))
    .sort((a, b) => b.avg - a.avg)

  if (averageSeverities.length > 0) {
    const highestSeverity = averageSeverities[0]
    patterns.push(`Your "${highestSeverity.name}" entries had the highest average severity at ${highestSeverity.avg.toFixed(1)}/5.`)
  }

  // Time of day patterns
  const timeOfDayFrequency: Record<string, number> = {}
  symptoms.forEach(s => {
    if (s.time_of_day) {
      timeOfDayFrequency[s.time_of_day] = (timeOfDayFrequency[s.time_of_day] || 0) + 1
    }
  })

  const sortedTimes = Object.entries(timeOfDayFrequency)
    .sort((a, b) => b[1] - a[1])

  if (sortedTimes.length > 0) {
    const mostCommonTime = sortedTimes[0]
    patterns.push(`Most of your symptom entries were recorded in the ${mostCommonTime[0].toLowerCase()}.`)
  }

  // Sleep patterns
  const symptomsWithSleep = symptoms.filter(s => s.sleep_hours !== null && s.sleep_hours !== undefined)
  if (symptomsWithSleep.length > 0) {
    const avgSleep = symptomsWithSleep.reduce((sum, s) => sum + (s.sleep_hours || 0), 0) / symptomsWithSleep.length
    patterns.push(`On days when you logged symptoms, you reported an average of ${avgSleep.toFixed(1)} hours of sleep.`)

    // Check correlation with most frequent symptom
    if (sortedSymptoms.length > 0) {
      const mostFrequentSymptom = sortedSymptoms[0][0]
      const mostFrequentSymptomEntries = symptoms.filter(s => s.symptom === mostFrequentSymptom && s.sleep_hours)
      if (mostFrequentSymptomEntries.length > 0) {
        const avgSleepForMostFrequent = mostFrequentSymptomEntries.reduce((sum, s) => sum + (s.sleep_hours || 0), 0) / mostFrequentSymptomEntries.length
        if (avgSleepForMostFrequent < 6) {
          patterns.push(`Your "${mostFrequentSymptom}" entries were more frequent on days when you recorded fewer than 6 hours of sleep. This is an observation from your logged data, not proof that lack of sleep caused the ${mostFrequentSymptom.toLowerCase()}.`)
        }
      }
    }
  }

  // Medication patterns
  const symptomsWithMeds = symptoms.filter(s => s.medication)
  if (symptomsWithMeds.length > 0) {
    const medicationFrequency: Record<string, number> = {}
    symptomsWithMeds.forEach(s => {
      if (s.medication) {
        medicationFrequency[s.medication] = (medicationFrequency[s.medication] || 0) + 1
      }
    })

    const sortedMeds = Object.entries(medicationFrequency)
      .sort((a, b) => b[1] - a[1])

    if (sortedMeds.length > 0) {
      patterns.push(`You recorded taking medications alongside ${symptomsWithMeds.length} symptom entries, with "${sortedMeds[0][0]}" being the most commonly logged.`)
    }
  }

  // Trend analysis
  if (symptoms.length >= 5) {
    const recentSymptoms = symptoms.slice(0, Math.ceil(symptoms.length / 2))
    const olderSymptoms = symptoms.slice(Math.ceil(symptoms.length / 2))

    const recentAvgSeverity = recentSymptoms.reduce((sum, s) => sum + s.severity, 0) / recentSymptoms.length
    const olderAvgSeverity = olderSymptoms.reduce((sum, s) => sum + s.severity, 0) / olderSymptoms.length

    if (recentAvgSeverity > olderAvgSeverity + 0.5) {
      patterns.push(`Your symptom severity has increased in recent entries compared to earlier ones. This may be worth discussing with your healthcare professional.`)
    } else if (recentAvgSeverity < olderAvgSeverity - 0.5) {
      patterns.push(`Your symptom severity has decreased in recent entries compared to earlier ones.`)
    }
  }

  // Recurring patterns
  const dateFrequency: Record<string, number> = {}
  symptoms.forEach(s => {
    const dayOfWeek = new Date(s.date).getDay()
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    dateFrequency[dayNames[dayOfWeek]] = (dateFrequency[dayNames[dayOfWeek]] || 0) + 1
  })

  const sortedDays = Object.entries(dateFrequency)
    .sort((a, b) => b[1] - a[1])

  if (sortedDays.length > 0 && sortedDays[0][1] > 1) {
    patterns.push(`You logged more symptoms on ${sortedDays[0][0]}s than other days of the week.`)
  }

  if (patterns.length === 0) {
    return "Based on your current symptom records, I don't have enough data to identify clear patterns. Continue logging symptoms regularly to enable more detailed pattern analysis."
  }

  return patterns.join('\n\n')
}
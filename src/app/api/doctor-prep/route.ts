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
        summary: 'No symptom data available for doctor visit preparation. Please log some symptoms first.',
        hasData: false 
      })
    }

    // Generate doctor visit summary
    const summary = generateDoctorVisitSummary(symptoms)

    return NextResponse.json({ summary, hasData: true })

  } catch (error) {
    console.error('Doctor Prep error:', error)
    return NextResponse.json({ error: 'Failed to generate summary' }, { status: 500 })
  }
}

function generateDoctorVisitSummary(symptoms: any[]): string {
  const lines: string[] = []
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  
  const recentSymptoms = symptoms.filter(s => new Date(s.date) >= thirtyDaysAgo)
  const allTimeSymptoms = symptoms

  lines.push('# Symptom Tracker Summary for Doctor Visit')
  lines.push('')
  lines.push(`**Report Generated:** ${new Date().toLocaleDateString()}`)
  lines.push(`**Period Covered:** Last 30 days (unless otherwise noted)`)
  lines.push('')

  // Symptom Overview
  lines.push('## Symptom Overview')
  lines.push('')

  // Calculate frequency
  const symptomFrequency: Record<string, number> = {}
  recentSymptoms.forEach(s => {
    symptomFrequency[s.symptom] = (symptomFrequency[s.symptom] || 0) + 1
  })

  const sortedSymptoms = Object.entries(symptomFrequency)
    .sort((a, b) => b[1] - a[1])

  if (sortedSymptoms.length > 0) {
    lines.push('### Most Frequently Logged Symptoms (Last 30 Days)')
    lines.push('')
    sortedSymptoms.slice(0, 5).forEach(([symptom, count]) => {
      const symptomEntries = recentSymptoms.filter(s => s.symptom === symptom)
      const avgSeverity = symptomEntries.reduce((sum, s) => sum + s.severity, 0) / symptomEntries.length
      lines.push(`- **${symptom}**: ${count} occurrences, Average severity: ${avgSeverity.toFixed(1)}/5`)
    })
    lines.push('')
  }

  // Calculate overall average severity
  const overallAvgSeverity = recentSymptoms.reduce((sum, s) => sum + s.severity, 0) / recentSymptoms.length
  lines.push(`**Overall Average Severity:** ${overallAvgSeverity.toFixed(1)}/5`)
  lines.push('')

  // Timeline Analysis
  lines.push('## Timeline Analysis')
  lines.push('')

  if (recentSymptoms.length > 0) {
    const mostRecent = recentSymptoms[0]
    const oldestRecent = recentSymptoms[recentSymptoms.length - 1]
    
    lines.push(`**Most Recent Entry:** ${mostRecent.date} - ${mostRecent.symptom} (Severity: ${mostRecent.severity}/5)`)
    lines.push(`**First Entry in Period:** ${oldestRecent.date}`)
    lines.push(`**Total Entries in Period:** ${recentSymptoms.length}`)
    lines.push('')

    // Check for increasing/decreasing frequency
    const firstHalf = recentSymptoms.slice(Math.ceil(recentSymptoms.length / 2))
    const secondHalf = recentSymptoms.slice(0, Math.ceil(recentSymptoms.length / 2))
    
    if (firstHalf.length > 0 && secondHalf.length > 0) {
      const firstHalfAvgSeverity = firstHalf.reduce((sum, s) => sum + s.severity, 0) / firstHalf.length
      const secondHalfAvgSeverity = secondHalf.reduce((sum, s) => sum + s.severity, 0) / secondHalf.length
      
      if (secondHalfAvgSeverity > firstHalfAvgSeverity + 0.5) {
        lines.push('**Recent Change:** Symptom severity has increased in more recent entries compared to earlier ones in this period.')
      } else if (secondHalfAvgSeverity < firstHalfAvgSeverity - 0.5) {
        lines.push('**Recent Change:** Symptom severity has decreased in more recent entries compared to earlier ones in this period.')
      }
    }
    lines.push('')
  }

  // Medications
  const symptomsWithMeds = allTimeSymptoms.filter(s => s.medication)
  if (symptomsWithMeds.length > 0) {
    lines.push('## Medications Recorded')
    lines.push('')
    
    const medicationFrequency: Record<string, { count: number; symptoms: Set<string> }> = {}
    symptomsWithMeds.forEach(s => {
      if (s.medication) {
        if (!medicationFrequency[s.medication]) {
          medicationFrequency[s.medication] = { count: 0, symptoms: new Set() }
        }
        medicationFrequency[s.medication].count++
        medicationFrequency[s.medication].symptoms.add(s.symptom)
      }
    })

    Object.entries(medicationFrequency).forEach(([med, data]) => {
      const symptomList = Array.from(data.symptoms).join(', ')
      lines.push(`- **${med}**: Recorded ${data.count} times (associated with: ${symptomList})`)
      if (symptomsWithMeds.find(s => s.medication === med && s.dosage)) {
        const dosages = [...new Set(symptomsWithMeds.filter(s => s.medication === med && s.dosage).map(s => s.dosage))].join(', ')
        lines.push(`  - Dosages: ${dosages}`)
      }
    })
    lines.push('')
  }

  // Context Factors
  lines.push('## Relevant Context Factors')
  lines.push('')

  // Sleep patterns
  const symptomsWithSleep = allTimeSymptoms.filter(s => s.sleep_hours !== null && s.sleep_hours !== undefined)
  if (symptomsWithSleep.length > 0) {
    const avgSleep = symptomsWithSleep.reduce((sum, s) => sum + (s.sleep_hours || 0), 0) / symptomsWithSleep.length
    const minSleep = Math.min(...symptomsWithSleep.map(s => s.sleep_hours || 0))
    const maxSleep = Math.max(...symptomsWithSleep.map(s => s.sleep_hours || 0))
    
    lines.push('### Sleep Patterns')
    lines.push(`- Average sleep on symptom days: ${avgSleep.toFixed(1)} hours`)
    lines.push(`- Range: ${minSleep} - ${maxSleep} hours`)
    
    const lowSleepDays = symptomsWithSleep.filter(s => (s.sleep_hours || 0) < 6)
    if (lowSleepDays.length > 0) {
      lines.push(`- Days with less than 6 hours of sleep: ${lowSleepDays.length} (${((lowSleepDays.length / symptomsWithSleep.length) * 100).toFixed(0)}%)`)
    }
    lines.push('')
  }

  // Time of day patterns
  const symptomsWithTime = allTimeSymptoms.filter(s => s.time_of_day)
  if (symptomsWithTime.length > 0) {
    const timeFrequency: Record<string, number> = {}
    symptomsWithTime.forEach(s => {
      if (s.time_of_day) {
        timeFrequency[s.time_of_day] = (timeFrequency[s.time_of_day] || 0) + 1
      }
    })

    lines.push('### Time of Day Patterns')
    Object.entries(timeFrequency)
      .sort((a, b) => b[1] - a[1])
      .forEach(([time, count]) => {
        lines.push(`- ${time}: ${count} entries (${((count / symptomsWithTime.length) * 100).toFixed(0)}%)`)
      })
    lines.push('')
  }

  // Mood patterns
  const symptomsWithMood = allTimeSymptoms.filter(s => s.mood)
  if (symptomsWithMood.length > 0) {
    const moodFrequency: Record<string, number> = {}
    symptomsWithMood.forEach(s => {
      if (s.mood) {
        moodFrequency[s.mood] = (moodFrequency[s.mood] || 0) + 1
      }
    })

    lines.push('### Mood Patterns')
    Object.entries(moodFrequency)
      .sort((a, b) => b[1] - a[1])
      .forEach(([mood, count]) => {
        lines.push(`- ${mood}: ${count} entries (${((count / symptomsWithMood.length) * 100).toFixed(0)}%)`)
      })
    lines.push('')
  }

  // Questions to Discuss
  lines.push('## Questions to Discuss with Healthcare Professional')
  lines.push('')
  
  const questions: string[] = []
  
  if (sortedSymptoms.length > 0) {
    questions.push(`Has the frequency of "${sortedSymptoms[0][0]}" changed significantly?`)
  }
  
  if (symptomsWithMeds.length > 0) {
    questions.push('Could any of my recorded medications or routines be relevant to my symptoms?')
  }
  
  if (symptomsWithSleep.length > 0) {
    const avgSleep = symptomsWithSleep.reduce((sum, s) => sum + (s.sleep_hours || 0), 0) / symptomsWithSleep.length
    if (avgSleep < 7) {
      questions.push('Could my sleep patterns be contributing to my symptoms?')
    }
  }
  
  questions.push('Are there additional factors I should be tracking?')
  questions.push('What lifestyle changes might help manage these symptoms?')
  questions.push('Are there any warning signs I should watch for?')

  questions.forEach((question, index) => {
    lines.push(`${index + 1}. ${question}`)
  })
  lines.push('')

  // Disclaimer
  lines.push('---')
  lines.push('')
  lines.push('*This summary is based on self-reported symptom data and is intended to help facilitate discussion with healthcare professionals. It does not constitute medical advice or diagnosis.*')

  return lines.join('\n')
}
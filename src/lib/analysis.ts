// Pattern analysis and doctor-visit summary.
//
// These run in the browser, so symptom data stored only on the device never has
// to be sent anywhere. They are plain rule-based calculations (no AI model).

import { formatLocalDate, parseLocalDate } from '@/lib/dateUtils'
import { AnalysisSymptom, parseSymptomsInput } from '@/lib/symptomInput'

export type AnalysisResult = { text: string; hasData: boolean } | { error: string }

/** Pattern insights for a list of symptom entries (any order, any source). */
export function getPatternInsights(input: unknown): AnalysisResult {
  const parsed = parseSymptomsInput(input)
  if ('error' in parsed) return parsed
  if (parsed.symptoms.length === 0) {
    return { text: 'No symptom data available for analysis. Please log some symptoms first.', hasData: false }
  }
  return { text: analyzeSymptomPatterns(parsed.symptoms), hasData: true }
}

/** Doctor-visit summary. `today` is the user's local date as "YYYY-MM-DD". */
export function getDoctorVisitSummary(input: unknown, today: string): AnalysisResult {
  const parsed = parseSymptomsInput(input)
  if ('error' in parsed) return parsed
  if (parsed.symptoms.length === 0) {
    return { text: 'No symptom data available for doctor visit preparation. Please log some symptoms first.', hasData: false }
  }
  return { text: generateDoctorVisitSummary(parsed.symptoms, today), hasData: true }
}

const LOW_SLEEP_HOURS = 6

/** `symptoms` must be sorted newest first (parseSymptomsInput does this). */
function analyzeSymptomPatterns(symptoms: AnalysisSymptom[]): string {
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
  const symptomsWithSleep = symptoms.filter(s => s.sleep_hours !== undefined)
  if (symptomsWithSleep.length > 0) {
    const avgSleep = symptomsWithSleep.reduce((sum, s) => sum + (s.sleep_hours ?? 0), 0) / symptomsWithSleep.length
    patterns.push(`On days when you logged symptoms, you reported an average of ${avgSleep.toFixed(1)} hours of sleep.`)

    // Compare how often the most frequent symptom comes with low sleep against
    // all other entries, and only mention it when there's a clear difference.
    if (sortedSymptoms.length > 0) {
      const mostFrequentSymptom = sortedSymptoms[0][0]
      const withSymptom = symptomsWithSleep.filter(s => s.symptom === mostFrequentSymptom)
      const others = symptomsWithSleep.filter(s => s.symptom !== mostFrequentSymptom)
      const lowSleepShare = (list: AnalysisSymptom[]) =>
        list.filter(s => (s.sleep_hours ?? 0) < LOW_SLEEP_HOURS).length / list.length

      if (withSymptom.length >= 3 && others.length >= 3) {
        const symptomShare = lowSleepShare(withSymptom)
        const otherShare = lowSleepShare(others)
        if (symptomShare - otherShare >= 0.2) {
          patterns.push(`${Math.round(symptomShare * 100)}% of your "${mostFrequentSymptom}" entries were logged with less than ${LOW_SLEEP_HOURS} hours of sleep, compared with ${Math.round(otherShare * 100)}% of your other entries. This is an observation from your logged data, not proof that lack of sleep caused the ${mostFrequentSymptom.toLowerCase()}.`)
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

  // Trend analysis: entries are newest first, so the first half is the most recent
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

  // Recurring patterns (weekday read from the local calendar date, not UTC)
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const dateFrequency: Record<string, number> = {}
  symptoms.forEach(s => {
    const dayName = dayNames[parseLocalDate(s.date).getDay()]
    dateFrequency[dayName] = (dateFrequency[dayName] || 0) + 1
  })

  const sortedDays = Object.entries(dateFrequency)
    .sort((a, b) => b[1] - a[1])

  // Only call out a weekday when it clearly leads, not on a tie
  if (sortedDays.length > 0 && sortedDays[0][1] > 1 && (sortedDays.length === 1 || sortedDays[0][1] > sortedDays[1][1])) {
    patterns.push(`You logged more symptoms on ${sortedDays[0][0]}s than other days of the week.`)
  }

  if (patterns.length === 0) {
    return "Based on your current symptom records, I don't have enough data to identify clear patterns. Continue logging symptoms regularly to enable more detailed pattern analysis."
  }

  return patterns.join('\n\n')
}

/** `symptoms` must be sorted newest first (parseSymptomsInput does this). `today` is "YYYY-MM-DD". */
function generateDoctorVisitSummary(symptoms: AnalysisSymptom[], today: string): string {
  const lines: string[] = []
  const cutoffDate = parseLocalDate(today)
  cutoffDate.setDate(cutoffDate.getDate() - 30)
  const cutoff = formatLocalDate(cutoffDate)

  // Dates are "YYYY-MM-DD", so string comparison is date order
  const recentSymptoms = symptoms.filter(s => s.date >= cutoff && s.date <= today)
  const allTimeSymptoms = symptoms
  const firstRecorded = allTimeSymptoms[allTimeSymptoms.length - 1].date

  lines.push('# Symptom Tracker Summary for Doctor Visit')
  lines.push('')
  lines.push(`**Report Generated:** ${today}`)
  lines.push(`**Period Covered:** Symptom Overview and Timeline cover the last 30 days (${cutoff} to ${today}). Medications and Context Factors cover all ${allTimeSymptoms.length} recorded entries (${firstRecorded} to ${allTimeSymptoms[0].date}).`)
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

  if (recentSymptoms.length > 0) {
    // Calculate overall average severity
    const overallAvgSeverity = recentSymptoms.reduce((sum, s) => sum + s.severity, 0) / recentSymptoms.length
    lines.push(`**Overall Average Severity (Last 30 Days):** ${overallAvgSeverity.toFixed(1)}/5`)
  } else {
    lines.push(`No symptoms were logged in the last 30 days. The most recent entry is from ${allTimeSymptoms[0].date}.`)
  }
  lines.push('')

  // Timeline Analysis
  lines.push('## Timeline Analysis (Last 30 Days)')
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
    lines.push('## Medications Recorded (All Entries)')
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
        const dosages = [...new Set(symptomsWithMeds.filter(s => s.medication === med && s.dosage).map(s => s.dosage as string))].join(', ')
        lines.push(`  - Dosages: ${dosages}`)
      }
    })
    lines.push('')
  }

  // Context Factors
  lines.push('## Relevant Context Factors (All Entries)')
  lines.push('')

  // Sleep patterns
  const symptomsWithSleep = allTimeSymptoms.filter(s => s.sleep_hours !== undefined)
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
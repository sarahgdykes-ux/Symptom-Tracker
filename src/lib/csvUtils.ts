import { Symptom, SymptomFormData } from '@/types/symptom'
import Papa from 'papaparse'

export function exportToCSV(symptoms: Symptom[]): string {
  const csvData = symptoms.map(s => ({
    date: s.date,
    symptom: s.symptom,
    severity: s.severity,
    notes: s.notes || '',
    medication: s.medication || '',
    dosage: s.dosage || '',
    time_of_day: s.time_of_day || '',
    sleep_hours: s.sleep_hours || '',
    mood: s.mood || '',
    weather: s.weather || '',
    location: s.location || '',
    meals: s.meals || '',
  }))

  return Papa.unparse(csvData)
}

export function downloadCSV(csvContent: string, filename: string = 'symptoms.csv') {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  URL.revokeObjectURL(url)
}

export function parseCSV(csvContent: string): Promise<{ data: any[], errors: string[] }> {
  return new Promise((resolve) => {
    const errors: string[] = []
    
    Papa.parse(csvContent, {
      header: true,
      skipEmptyLines: true,
      complete: (results: any) => {
        const validData: any[] = []
        
        results.data.forEach((row: any, index: number) => {
          try {
            // Validate required fields
            if (!row.date || !row.symptom) {
              errors.push(`Row ${index + 1}: Missing required fields (date or symptom)`)
              return
            }

            // Validate severity
            const severity = parseInt(row.severity)
            if (isNaN(severity) || severity < 1 || severity > 5) {
              errors.push(`Row ${index + 1}: Invalid severity value (${row.severity}). Must be between 1 and 5.`)
              return
            }

            // Validate date format
            const date = new Date(row.date)
            if (isNaN(date.getTime())) {
              errors.push(`Row ${index + 1}: Invalid date format (${row.date})`)
              return
            }

            // Clean and validate the data
            const cleanRow: SymptomFormData = {
              date: row.date,
              symptom: row.symptom.trim(),
              severity: severity,
              notes: row.notes?.trim() || undefined,
              medication: row.medication?.trim() || undefined,
              dosage: row.dosage?.trim() || undefined,
              time_of_day: row.time_of_day?.trim() || undefined,
              sleep_hours: row.sleep_hours ? parseFloat(row.sleep_hours) : undefined,
              mood: row.mood?.trim() || undefined,
              weather: row.weather?.trim() || undefined,
              location: row.location?.trim() || undefined,
              meals: row.meals?.trim() || undefined,
            }

            validData.push(cleanRow)
          } catch (error) {
            errors.push(`Row ${index + 1}: Failed to parse row`)
          }
        })

        resolve({ data: validData, errors })
      },
      error: (error: any) => {
        errors.push(`CSV parsing error: ${error.message}`)
        resolve({ data: [], errors })
      }
    })
  })
}

export function validateCSVStructure(csvContent: string): { valid: boolean, error?: string } {
  const lines = csvContent.split('\n').filter(line => line.trim())
  
  if (lines.length < 2) {
    return { valid: false, error: 'CSV file must have at least a header row and one data row' }
  }

  const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
  const requiredHeaders = ['date', 'symptom', 'severity']
  
  for (const required of requiredHeaders) {
    if (!headers.includes(required)) {
      return { valid: false, error: `Missing required header: ${required}` }
    }
  }

  return { valid: true }
}
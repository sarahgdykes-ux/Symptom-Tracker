import { Symptom, SymptomFormData } from '@/types/symptom'
import { normalizeDateInput } from '@/lib/dateUtils'
import Papa from 'papaparse'

const REQUIRED_HEADERS = ['date', 'symptom', 'severity']

// Header names are matched case-insensitively and without surrounding spaces,
// so "Date", " date " and "DATE" all work. Excel's byte-order mark is removed too.
const normalizeHeader = (header: string) => header.replace(/^﻿/, '').trim().toLowerCase()

export function exportToCSV(symptoms: Symptom[]): string {
  const csvData = symptoms.map(s => ({
    date: s.date,
    symptom: s.symptom,
    severity: s.severity,
    notes: s.notes || '',
    medication: s.medication || '',
    dosage: s.dosage || '',
    time_of_day: s.time_of_day || '',
    // Keep 0 hours of sleep; only leave the cell empty when nothing was recorded
    sleep_hours: s.sleep_hours ?? '',
    mood: s.mood || '',
    weather: s.weather || '',
    location: s.location || '',
    meals: s.meals || '',
  }))

  // escapeFormulae stops a note like "=HYPERLINK(...)" running as a formula
  // when the export is opened in Excel or Google Sheets.
  return Papa.unparse(csvData, { escapeFormulae: true })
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

// Undo the leading apostrophe that escapeFormulae adds, so exported files re-import cleanly
const unescapeCell = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  const unescaped = /^'[=+\-@\t\r]/.test(trimmed) ? trimmed.slice(1) : trimmed
  return unescaped === '' ? undefined : unescaped
}

export function parseCSV(csvContent: string): Promise<{ data: SymptomFormData[], errors: string[] }> {
  return new Promise((resolve) => {
    const errors: string[] = []

    Papa.parse<Record<string, string>>(csvContent, {
      header: true,
      skipEmptyLines: true,
      transformHeader: normalizeHeader,
      complete: (results) => {
        const validData: SymptomFormData[] = []

        results.data.forEach((row, index) => {
          // Row numbers as the user sees them in a spreadsheet (header is row 1)
          const rowNumber = index + 2
          try {
            const symptom = unescapeCell(row.symptom)

            // Validate required fields
            if (!row.date || !symptom) {
              errors.push(`Row ${rowNumber}: Missing required fields (date or symptom)`)
              return
            }

            // Validate severity (whole number 1-5)
            const severity = Number(String(row.severity ?? '').trim())
            if (!Number.isInteger(severity) || severity < 1 || severity > 5) {
              errors.push(`Row ${rowNumber}: Invalid severity value (${row.severity}). Must be a whole number from 1 to 5.`)
              return
            }

            // Validate date and store it as YYYY-MM-DD so sorting and filtering work
            const date = normalizeDateInput(row.date)
            if (!date) {
              errors.push(`Row ${rowNumber}: Invalid date format (${row.date})`)
              return
            }

            // Validate sleep hours if present
            let sleepHours: number | undefined
            const sleepRaw = String(row.sleep_hours ?? '').trim()
            if (sleepRaw !== '') {
              sleepHours = Number(sleepRaw)
              if (!Number.isFinite(sleepHours) || sleepHours < 0 || sleepHours > 24) {
                errors.push(`Row ${rowNumber}: Invalid sleep hours (${row.sleep_hours}). Must be between 0 and 24.`)
                return
              }
            }

            validData.push({
              date,
              symptom,
              severity,
              notes: unescapeCell(row.notes),
              medication: unescapeCell(row.medication),
              dosage: unescapeCell(row.dosage),
              time_of_day: unescapeCell(row.time_of_day),
              sleep_hours: sleepHours,
              mood: unescapeCell(row.mood),
              weather: unescapeCell(row.weather),
              location: unescapeCell(row.location),
              meals: unescapeCell(row.meals),
            })
          } catch {
            errors.push(`Row ${rowNumber}: Failed to parse row`)
          }
        })

        resolve({ data: validData, errors })
      },
      error: (error: Error) => {
        errors.push(`CSV parsing error: ${error.message}`)
        resolve({ data: [], errors })
      }
    })
  })
}

export function validateCSVStructure(csvContent: string): { valid: boolean, error?: string } {
  // Use the CSV parser for the header too, so quoted headers are handled correctly
  const preview = Papa.parse<string[]>(csvContent, { preview: 2, skipEmptyLines: true })
  const rows = preview.data

  if (rows.length < 2) {
    return { valid: false, error: 'CSV file must have at least a header row and one data row' }
  }

  const headers = rows[0].map(normalizeHeader)

  for (const required of REQUIRED_HEADERS) {
    if (!headers.includes(required)) {
      return { valid: false, error: `Missing required header: ${required}` }
    }
  }

  return { valid: true }
}

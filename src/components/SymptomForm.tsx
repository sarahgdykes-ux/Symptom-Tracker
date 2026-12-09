'use client'

import { useState } from 'react'
import { SEVERITY_LEVELS, TIME_OF_DAY_OPTIONS, MOOD_OPTIONS, WEATHER_OPTIONS, SymptomFormData } from '@/types/symptom'
import { MAX_LENGTHS, SymptomFormErrors, SymptomFormField, SymptomFormValues, validateSymptomForm } from '@/lib/symptomSchema'
import { todayLocalISO } from '@/lib/dateUtils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SevereSymptomNotice, isSevere } from '@/components/SevereSymptomNotice'

interface SymptomFormProps {
  initialValues: SymptomFormValues
  description: string
  submitLabel: string
  submittingLabel: string
  /** Set after a successful save so the entry can't be saved twice */
  locked?: boolean
  /** Save the cleaned data; throw to show a "couldn't save" message */
  onSubmit: (data: SymptomFormData) => Promise<void>
  onCancel: () => void
}

/** The symptom form shared by Log Symptom and Edit Symptom. */
export function SymptomForm({
  initialValues,
  description,
  submitLabel,
  submittingLabel,
  locked = false,
  onSubmit,
  onCancel,
}: SymptomFormProps) {
  const [values, setValues] = useState<SymptomFormValues>(initialValues)
  const [errors, setErrors] = useState<SymptomFormErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  // The latest date that can be picked: today, in local time
  const [today] = useState(todayLocalISO)
  const disabled = submitting || locked

  const setField = <K extends SymptomFormField>(field: K, value: SymptomFormValues[K]) => {
    setValues(prev => ({ ...prev, [field]: value }))
    // Clear a field's error as soon as the user changes it
    setErrors(prev => (prev[field] ? { ...prev, [field]: undefined } : prev))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    const result = validateSymptomForm(values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }

    setErrors({})
    setSubmitting(true)
    try {
      await onSubmit(result.data)
    } catch (err) {
      console.error(err)
      setSubmitError('Failed to save symptom. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // Props that link a field to its error message for screen readers
  const errorProps = (field: SymptomFormField) => ({
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  })

  const fieldError = (field: SymptomFormField) =>
    errors[field] ? (
      <p id={`${field}-error`} className="text-sm text-red-600">{errors[field]}</p>
    ) : null

  const textField = (field: SymptomFormField, label: string, placeholder: string, maxLength: number) => (
    <div className="space-y-2">
      <Label htmlFor={field}>{label}</Label>
      <Input
        id={field}
        placeholder={placeholder}
        value={values[field] as string}
        onChange={(e) => setField(field, e.target.value)}
        maxLength={maxLength}
        disabled={disabled}
        {...errorProps(field)}
      />
      {fieldError(field)}
    </div>
  )

  const selectField = (field: 'time_of_day' | 'mood' | 'weather', label: string, placeholder: string, options: string[]) => (
    <div className="space-y-2">
      <Label htmlFor={field}>{label}</Label>
      <Select
        value={values[field]}
        onValueChange={(value) => setField(field, value || '')}
        disabled={disabled}
      >
        <SelectTrigger id={field} {...errorProps(field)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {fieldError(field)}
    </div>
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Symptom Details</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {submitError && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        {/* noValidate: the Zod rules give clearer messages than the browser's */}
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {/* Required Fields */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="date">Date *</Label>
              <Input
                id="date"
                type="date"
                value={values.date}
                max={today}
                onChange={(e) => setField('date', e.target.value)}
                aria-required="true"
                disabled={disabled}
                {...errorProps('date')}
              />
              {fieldError('date')}
            </div>

            <div className="space-y-2">
              <Label htmlFor="symptom">Symptom *</Label>
              <Input
                id="symptom"
                placeholder="e.g., Headache, Fatigue, Nausea"
                value={values.symptom}
                onChange={(e) => setField('symptom', e.target.value)}
                maxLength={MAX_LENGTHS.symptom}
                aria-required="true"
                disabled={disabled}
                {...errorProps('symptom')}
              />
              {fieldError('symptom')}
            </div>

            <div className="space-y-2">
              <Label htmlFor="severity">Severity *</Label>
              <Select
                value={values.severity.toString()}
                onValueChange={(value) => { if (value) setField('severity', parseInt(value, 10)) }}
                disabled={disabled}
              >
                <SelectTrigger id="severity" {...errorProps('severity')}>
                  <SelectValue placeholder="Select severity" />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITY_LEVELS.map((level) => (
                    <SelectItem key={level.value} value={level.value.toString()}>
                      {level.value} — {level.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldError('severity')}
              {isSevere(values.severity) && <SevereSymptomNotice className="mt-2" />}
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                placeholder="Additional details about the symptom..."
                value={values.notes}
                onChange={(e) => setField('notes', e.target.value)}
                rows={3}
                maxLength={MAX_LENGTHS.notes}
                disabled={disabled}
                {...errorProps('notes')}
              />
              {fieldError('notes')}
            </div>
          </div>

          {/* Optional Fields */}
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium mb-4">Additional Information (Optional)</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {textField('medication', 'Medication', 'e.g., Ibuprofen', MAX_LENGTHS.medication)}
                {textField('dosage', 'Dosage', 'e.g., 200mg', MAX_LENGTHS.dosage)}
              </div>

              {selectField('time_of_day', 'Time of Day', 'Select time of day', TIME_OF_DAY_OPTIONS)}

              <div className="space-y-2">
                <Label htmlFor="sleep_hours">Sleep Hours</Label>
                <Input
                  id="sleep_hours"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="24"
                  placeholder="e.g., 7.5"
                  value={values.sleep_hours}
                  onChange={(e) => setField('sleep_hours', e.target.value)}
                  disabled={disabled}
                  {...errorProps('sleep_hours')}
                />
                {fieldError('sleep_hours')}
              </div>

              {selectField('mood', 'Mood', 'Select mood', MOOD_OPTIONS)}
              {selectField('weather', 'Weather', 'Select weather', WEATHER_OPTIONS)}
              {textField('location', 'Location', 'e.g., Home, Office', MAX_LENGTHS.location)}
              {textField('meals', 'Meals', 'e.g., Light breakfast, Heavy dinner', MAX_LENGTHS.meals)}
            </div>
          </div>

          <div className="flex gap-4">
            <Button type="submit" disabled={disabled} className="flex-1">
              {submitting ? submittingLabel : submitLabel}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useDemoAuth } from '@/contexts/DemoAuthContext'
import { supabase } from '@/lib/supabase'
import { SEVERITY_LEVELS, TIME_OF_DAY_OPTIONS, MOOD_OPTIONS, WEATHER_OPTIONS } from '@/types/symptom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export const dynamic = 'force-dynamic'

export default function AddSymptomPage() {
  const { user, isDemo } = useAuth()
  const demoAuth = useDemoAuth()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    symptom: '',
    severity: 3,
    notes: '',
    medication: '',
    dosage: '',
    time_of_day: '',
    sleep_hours: '',
    mood: '',
    weather: '',
    location: '',
    meals: '',
  })

  const handleChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!user && !isDemo) {
      setError('You must be logged in to add symptoms')
      return
    }

    // Validation
    if (!formData.date || !formData.symptom) {
      setError('Date and symptom are required')
      return
    }

    if (formData.severity < 1 || formData.severity > 5) {
      setError('Severity must be between 1 and 5')
      return
    }

    try {
      setLoading(true)
      setError(null)

      if (isDemo) {
        await demoAuth.addSymptom({
          date: formData.date,
          symptom: formData.symptom,
          severity: formData.severity,
          notes: formData.notes || null,
          medication: formData.medication || null,
          dosage: formData.dosage || null,
          time_of_day: formData.time_of_day || null,
          sleep_hours: formData.sleep_hours ? parseFloat(formData.sleep_hours) : null,
          mood: formData.mood || null,
          weather: formData.weather || null,
          location: formData.location || null,
          meals: formData.meals || null,
        })
      } else {
        if (!supabase) {
          setError('Supabase not configured')
          return
        }

        const { error: insertError } = await supabase.from('symptoms').insert({
          user_id: user?.id,
          date: formData.date,
          symptom: formData.symptom,
          severity: formData.severity,
          notes: formData.notes || null,
          medication: formData.medication || null,
          dosage: formData.dosage || null,
          time_of_day: formData.time_of_day || null,
          sleep_hours: formData.sleep_hours ? parseFloat(formData.sleep_hours) : null,
          mood: formData.mood || null,
          weather: formData.weather || null,
          location: formData.location || null,
          meals: formData.meals || null,
        })

        if (insertError) throw insertError
      }

      setSuccess(true)
      setTimeout(() => {
        router.push('/')
      }, 1500)
    } catch (err) {
      setError('Failed to save symptom. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Log a Symptom</h1>
        <p className="text-gray-600 mt-2">Record your symptoms and related information</p>
        {isDemo && (
          <Badge variant="secondary" className="mt-2">Demo Mode</Badge>
        )}
      </div>

      {success && (
        <Alert className="mb-6 bg-green-50 border-green-200">
          <AlertDescription className="text-green-800">
            Symptom saved successfully! Redirecting to dashboard...
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Symptom Details</CardTitle>
          <CardDescription>Fill in the required fields and any additional information</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Required Fields */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => handleChange('date', e.target.value)}
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="symptom">Symptom *</Label>
                <Input
                  id="symptom"
                  placeholder="e.g., Headache, Fatigue, Nausea"
                  value={formData.symptom}
                  onChange={(e) => handleChange('symptom', e.target.value)}
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="severity">Severity *</Label>
                <Select 
                  value={formData.severity.toString()} 
                  onValueChange={(value) => handleChange('severity', value ? parseInt(value) : 3)}
                >
                  <SelectTrigger>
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
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Additional details about the symptom..."
                  value={formData.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  rows={3}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Optional Fields */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium mb-4">Additional Information (Optional)</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="medication">Medication</Label>
                    <Input
                      id="medication"
                      placeholder="e.g., Ibuprofen"
                      value={formData.medication}
                      onChange={(e) => handleChange('medication', e.target.value)}
                      disabled={loading}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dosage">Dosage</Label>
                    <Input
                      id="dosage"
                      placeholder="e.g., 200mg"
                      value={formData.dosage}
                      onChange={(e) => handleChange('dosage', e.target.value)}
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="time_of_day">Time of Day</Label>
                  <Select 
                    value={formData.time_of_day} 
                    onValueChange={(value) => handleChange('time_of_day', value || '')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select time of day" />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_OF_DAY_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sleep_hours">Sleep Hours</Label>
                  <Input
                    id="sleep_hours"
                    type="number"
                    step="0.1"
                    min="0"
                    max="24"
                    placeholder="e.g., 7.5"
                    value={formData.sleep_hours}
                    onChange={(e) => handleChange('sleep_hours', e.target.value)}
                    disabled={loading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="mood">Mood</Label>
                  <Select 
                    value={formData.mood} 
                    onValueChange={(value) => handleChange('mood', value || '')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select mood" />
                    </SelectTrigger>
                    <SelectContent>
                      {MOOD_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="weather">Weather</Label>
                  <Select 
                    value={formData.weather} 
                    onValueChange={(value) => handleChange('weather', value || '')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select weather" />
                    </SelectTrigger>
                    <SelectContent>
                      {WEATHER_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    placeholder="e.g., Home, Office"
                    value={formData.location}
                    onChange={(e) => handleChange('location', e.target.value)}
                    disabled={loading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="meals">Meals</Label>
                  <Input
                    id="meals"
                    placeholder="e.g., Light breakfast, Heavy dinner"
                    value={formData.meals}
                    onChange={(e) => handleChange('meals', e.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? 'Saving...' : 'Save Symptom'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/')}
                disabled={loading}
              >
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
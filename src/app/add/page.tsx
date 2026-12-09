'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useRequireAuth } from '@/contexts/AuthContext'
import { useDeviceStorage } from '@/contexts/DeviceStorageContext'
import { supabase } from '@/lib/supabase'
import { todayLocalISO } from '@/lib/dateUtils'
import { emptySymptomForm } from '@/lib/symptomSchema'
import { toSymptomRow } from '@/lib/symptomRows'
import { SymptomFormData } from '@/types/symptom'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { SymptomForm } from '@/components/SymptomForm'
import { SevereSymptomNotice, isSevere } from '@/components/SevereSymptomNotice'

export const dynamic = 'force-dynamic'

export default function AddSymptomPage() {
  const { user, isDeviceMode, ready } = useRequireAuth()
  const device = useDeviceStorage()
  const router = useRouter()
  const [initialValues] = useState(() => emptySymptomForm(todayLocalISO()))
  // The entry once it has been saved (drives the success message)
  const [saved, setSaved] = useState<SymptomFormData | null>(null)

  const handleSave = async (data: SymptomFormData) => {
    if (isDeviceMode) {
      await device.addSymptom(data)
    } else {
      if (!supabase || !user) throw new Error('Not signed in')
      const { error } = await supabase.from('symptoms').insert(toSymptomRow(data, user.id))
      if (error) throw error
    }

    setSaved(data)
    // Severe entries stay on this page so the note about getting help isn't missed
    if (!isSevere(data.severity)) {
      setTimeout(() => router.push('/'), 1500)
    }
  }

  if (!ready) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const savedSevere = saved !== null && isSevere(saved.severity)

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Log a Symptom</h1>
        <p className="text-gray-600 mt-2">Record your symptoms and related information</p>
        {isDeviceMode && (
          <Badge variant="secondary" className="mt-2">Saved on this device</Badge>
        )}
      </div>

      {saved && (
        <Alert className="mb-6 bg-green-50 border-green-200">
          <AlertDescription className="text-green-800">
            {savedSevere ? (
              <span className="flex items-center justify-between gap-4">
                Symptom saved.
                <Button size="sm" variant="outline" onClick={() => router.push('/')}>Go to dashboard</Button>
              </span>
            ) : (
              'Symptom saved successfully! Redirecting to dashboard...'
            )}
          </AlertDescription>
        </Alert>
      )}
      {savedSevere && <SevereSymptomNotice className="mb-6" />}

      <SymptomForm
        initialValues={initialValues}
        description="Fill in the required fields and any additional information"
        submitLabel="Save Symptom"
        submittingLabel="Saving..."
        locked={saved !== null}
        onSubmit={handleSave}
        onCancel={() => router.push('/')}
      />
    </div>
  )
}

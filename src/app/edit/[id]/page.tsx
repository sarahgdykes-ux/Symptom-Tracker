'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useRequireAuth } from '@/contexts/AuthContext'
import { useDeviceStorage } from '@/contexts/DeviceStorageContext'
import { supabase } from '@/lib/supabase'
import { symptomToFormValues } from '@/lib/symptomSchema'
import { toSymptomColumns } from '@/lib/symptomRows'
import { Symptom, SymptomFormData } from '@/types/symptom'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { SymptomForm } from '@/components/SymptomForm'
import { SevereSymptomNotice, isSevere } from '@/components/SevereSymptomNotice'

export const dynamic = 'force-dynamic'

/** Finds one of the user's own entries, or null if it doesn't exist (or isn't theirs). */
async function loadSymptom(
  id: string,
  isDeviceMode: boolean,
  userId: string | null,
  getDeviceSymptoms: () => Symptom[],
): Promise<Symptom | null> {
  if (isDeviceMode) {
    return getDeviceSymptoms().find(s => s.id === id) ?? null
  }
  if (!supabase) throw new Error('Supabase not configured')
  if (!userId) return null

  const { data, error } = await supabase
    .from('symptoms')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  return (data as Symptom | null) ?? null
}

type LoadState =
  | { status: 'loading' }
  | { status: 'loaded'; symptom: Symptom }
  | { status: 'not-found' }
  | { status: 'error' }

export default function EditSymptomPage() {
  const { user, isDeviceMode, ready } = useRequireAuth()
  const params = useParams<{ id: string }>()
  const id = params.id
  const device = useDeviceStorage()
  const router = useRouter()
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' })
  // The updated entry once it has been saved (drives the success message)
  const [saved, setSaved] = useState<SymptomFormData | null>(null)

  // Load the entry once there is a signed-in user (account or on-device).
  // State is only set after loading finishes, never directly in the effect.
  const userId = user?.id ?? null
  const { getSymptoms: getDeviceSymptoms } = device
  useEffect(() => {
    if (!ready || !id) return
    let cancelled = false

    loadSymptom(id, isDeviceMode, userId, getDeviceSymptoms)
      .then(symptom => {
        if (!cancelled) setLoadState(symptom ? { status: 'loaded', symptom } : { status: 'not-found' })
      })
      .catch(err => {
        console.error(err)
        if (!cancelled) setLoadState({ status: 'error' })
      })

    return () => {
      cancelled = true
    }
  }, [ready, id, isDeviceMode, userId, getDeviceSymptoms])

  const handleSave = async (data: SymptomFormData) => {
    if (isDeviceMode) {
      const updated = await device.updateSymptom(id, data)
      if (!updated) throw new Error('Symptom not found')
    } else {
      if (!supabase || !userId) throw new Error('Not signed in')
      const { data: updatedRows, error } = await supabase
        .from('symptoms')
        .update(toSymptomColumns(data))
        .eq('id', id)
        .eq('user_id', userId)
        .select('id')

      if (error) throw error
      // An update that matched no rows isn't an error in Supabase, so check explicitly
      if (!updatedRows || updatedRows.length === 0) throw new Error('Symptom not found')
    }

    setSaved(data)
    // Severe entries stay on this page so the note about getting help isn't missed
    if (!isSevere(data.severity)) {
      setTimeout(() => router.push('/history'), 1500)
    }
  }

  if (loadState.status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (loadState.status !== 'loaded') {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Alert variant="destructive">
          <AlertDescription>
            {loadState.status === 'not-found' ? 'Symptom not found' : 'Failed to load symptom'}
          </AlertDescription>
        </Alert>
        <Button onClick={() => router.push('/history')} className="mt-4">
          Back to History
        </Button>
      </div>
    )
  }

  const savedSevere = saved !== null && isSevere(saved.severity)

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Edit Symptom</h1>
        <p className="text-gray-600 mt-2">Update your symptom record</p>
        {isDeviceMode && (
          <Badge variant="secondary" className="mt-2">Saved on this device</Badge>
        )}
      </div>

      {saved && (
        <Alert className="mb-6 bg-green-50 border-green-200">
          <AlertDescription className="text-green-800">
            {savedSevere ? (
              <span className="flex items-center justify-between gap-4">
                Symptom updated.
                <Button size="sm" variant="outline" onClick={() => router.push('/history')}>Back to history</Button>
              </span>
            ) : (
              'Symptom updated successfully! Redirecting to history...'
            )}
          </AlertDescription>
        </Alert>
      )}
      {savedSevere && <SevereSymptomNotice className="mb-6" />}

      <SymptomForm
        key={loadState.symptom.id}
        initialValues={symptomToFormValues(loadState.symptom)}
        description="Update the symptom information"
        submitLabel="Update Symptom"
        submittingLabel="Updating..."
        locked={saved !== null}
        onSubmit={handleSave}
        onCancel={() => router.push('/history')}
      />
    </div>
  )
}

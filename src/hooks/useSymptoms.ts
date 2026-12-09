'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useDeviceStorage } from '@/contexts/DeviceStorageContext'
import { Symptom } from '@/types/symptom'

async function loadSymptoms(
  isDeviceMode: boolean,
  userId: string | null,
  getDeviceSymptoms: () => Symptom[],
): Promise<Symptom[]> {
  if (isDeviceMode) return getDeviceSymptoms()
  if (!supabase) throw new Error('Supabase not configured')
  if (!userId) return []

  const { data, error } = await supabase
    .from('symptoms')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as Symptom[]
}

interface LoadedState {
  /** Which source/user/reload this result belongs to */
  key: string
  symptoms: Symptom[]
  error: string | null
}

/**
 * Loads the signed-in user's symptoms (from this device or their account), newest first.
 * Pass `enabled = false` until there is a signed-in user.
 * Call `reload()` after adding, deleting or importing entries.
 */
export function useSymptoms(enabled: boolean) {
  const { user, isDeviceMode } = useAuth()
  const { getSymptoms: getDeviceSymptoms } = useDeviceStorage()
  const userId = user?.id ?? null
  const [reloadCount, setReloadCount] = useState(0)
  const [loaded, setLoaded] = useState<LoadedState | null>(null)

  const key = `${isDeviceMode ? 'device' : `account:${userId ?? ''}`}:${reloadCount}`

  useEffect(() => {
    if (!enabled) return
    let cancelled = false

    loadSymptoms(isDeviceMode, userId, getDeviceSymptoms)
      .then(symptoms => {
        if (!cancelled) setLoaded({ key, symptoms, error: null })
      })
      .catch(err => {
        console.error(err)
        if (!cancelled) setLoaded({ key, symptoms: [], error: 'Failed to load symptoms' })
      })

    // Ignore a result that arrives after the user or source has changed
    return () => {
      cancelled = true
    }
  }, [enabled, key, isDeviceMode, userId, getDeviceSymptoms])

  const reload = useCallback(() => setReloadCount(count => count + 1), [])

  // Only use a result that matches the current user, source and reload
  const current = loaded !== null && loaded.key === key ? loaded : null

  return {
    symptoms: current?.symptoms ?? [],
    loading: current === null,
    error: current?.error ?? null,
    reload,
  }
}

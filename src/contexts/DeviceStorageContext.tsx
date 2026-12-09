'use client'

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react'
import { DeviceUser, DeviceSymptom, DEVICE_USER_KEY, isDeviceModeOn, setDeviceModeOn, getDeviceUser, setDeviceUser, clearDeviceUser, getStoredDeviceSymptoms, setStoredDeviceSymptoms, addDeviceSymptom, updateDeviceSymptom, deleteDeviceSymptom, generateDeviceSampleSymptoms, clearDeviceStorage, subscribeToDeviceChanges } from '@/lib/deviceStorage'
import { sortNewestFirst } from '@/lib/dateUtils'
import { SymptomFormData } from '@/types/symptom'

// On-device storage mode: entries are kept in this browser's localStorage and
// never sent to a server.
//
// It has a single local user. Using a fixed id means entries logged in an
// earlier session are still visible after exiting and re-entering on-device mode.
const DEVICE_USER: DeviceUser = {
  // Saved entries are linked to this id, so keep it as it is
  id: 'demo-user',
  email: 'on-device@localhost',
  name: 'On-device user',
}

type Nullable<T> = { [K in keyof T]: T[K] | null }

/** Fields accepted when adding or updating an on-device entry. Optional fields may be null. */
export type DeviceSymptomInput =
  Pick<SymptomFormData, 'date' | 'symptom' | 'severity'> &
  Partial<Nullable<Omit<SymptomFormData, 'date' | 'symptom' | 'severity'>>>

type StoredFields = Omit<DeviceSymptom, 'id' | 'user_id' | 'created_at' | 'updated_at'>

// Copy only known fields, turning null into "not recorded"
function toStoredFields(input: DeviceSymptomInput): StoredFields {
  return {
    date: input.date,
    symptom: input.symptom,
    severity: input.severity,
    notes: input.notes ?? undefined,
    medication: input.medication ?? undefined,
    dosage: input.dosage ?? undefined,
    time_of_day: input.time_of_day ?? undefined,
    sleep_hours: input.sleep_hours ?? undefined,
    mood: input.mood ?? undefined,
    weather: input.weather ?? undefined,
    location: input.location ?? undefined,
    meals: input.meals ?? undefined,
  }
}

interface DeviceStorageContextType {
  isDeviceMode: boolean
  enableDeviceMode: () => void
  disableDeviceMode: () => void
  /** Permanently deletes every on-device entry and leaves on-device mode. Only call after the user confirms. */
  clearDeviceData: () => void
  user: DeviceUser | null
  /** True until the browser's saved state has been read (during the first render on the server). */
  loading: boolean
  getSymptoms: () => DeviceSymptom[]
  addSymptom: (symptom: DeviceSymptomInput) => Promise<DeviceSymptom>
  updateSymptom: (id: string, symptom: DeviceSymptomInput) => Promise<DeviceSymptom | null>
  removeSymptom: (id: string) => Promise<boolean>
  loadSampleData: () => Promise<void>
}

const DeviceStorageContext = createContext<DeviceStorageContextType | undefined>(undefined)

// What React subscribes to: null when on-device mode is off, otherwise the saved
// user as a string (a string so React can tell cheaply whether it changed).
function getDeviceSnapshot(): string | null {
  if (!isDeviceModeOn()) return null
  return localStorage.getItem(DEVICE_USER_KEY) ?? JSON.stringify(DEVICE_USER)
}

// There's no localStorage on the server, so the server always renders "off"
const getServerDeviceSnapshot = () => null

const subscribeNever = () => () => {}

function parseDeviceUser(snapshot: string): DeviceUser {
  try {
    const parsed = JSON.parse(snapshot) as Partial<DeviceUser> | null
    if (parsed && typeof parsed.id === 'string') {
      return { id: parsed.id, email: parsed.email ?? DEVICE_USER.email, name: parsed.name ?? DEVICE_USER.name }
    }
  } catch {
    // fall through to the default user
  }
  return DEVICE_USER
}

function ownsSymptom(id: string, userId: string): boolean {
  return getStoredDeviceSymptoms().some(s => s.id === id && s.user_id === userId)
}

export function DeviceStorageProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(subscribeToDeviceChanges, getDeviceSnapshot, getServerDeviceSnapshot)
  // false while rendering on the server and during hydration, true afterwards
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false)

  const isDeviceMode = snapshot !== null
  const user = useMemo(() => (snapshot === null ? null : parseDeviceUser(snapshot)), [snapshot])

  // Turning on-device mode on also signs in the local user, so every page sees
  // "on-device mode + user" together straight away.
  const enableDeviceMode = useCallback(() => {
    setDeviceUser(getDeviceUser() ?? DEVICE_USER)
    setDeviceModeOn(true)
  }, [])

  // Leaves logged symptoms in localStorage so they're still there next time.
  const disableDeviceMode = useCallback(() => {
    setDeviceModeOn(false)
    clearDeviceUser()
  }, [])

  const clearDeviceData = useCallback(() => {
    clearDeviceStorage()
  }, [])

  const requireDeviceUser = useCallback((): DeviceUser => {
    if (!isDeviceMode || !user) {
      throw new Error('On-device mode not enabled')
    }
    return user
  }, [isDeviceMode, user])

  const getSymptoms = useCallback((): DeviceSymptom[] => {
    if (!isDeviceMode || !user) return []
    return sortNewestFirst(getStoredDeviceSymptoms().filter(s => s.user_id === user.id))
  }, [isDeviceMode, user])

  const addSymptom = useCallback(async (symptom: DeviceSymptomInput) => {
    const deviceUser = requireDeviceUser()
    return addDeviceSymptom({ ...toStoredFields(symptom), user_id: deviceUser.id })
  }, [requireDeviceUser])

  const updateSymptom = useCallback(async (id: string, symptom: DeviceSymptomInput) => {
    const deviceUser = requireDeviceUser()
    if (!ownsSymptom(id, deviceUser.id)) return null
    // Only known fields are copied, so an update can't change the id or owner
    return updateDeviceSymptom(id, toStoredFields(symptom))
  }, [requireDeviceUser])

  const removeSymptom = useCallback(async (id: string) => {
    const deviceUser = requireDeviceUser()
    if (!ownsSymptom(id, deviceUser.id)) return false
    return deleteDeviceSymptom(id)
  }, [requireDeviceUser])

  const loadSampleData = useCallback(async () => {
    const deviceUser = requireDeviceUser()
    const existing = getStoredDeviceSymptoms()
    if (existing.some(s => s.user_id === deviceUser.id)) {
      return // Don't load sample data if the user already has data
    }
    setStoredDeviceSymptoms([...existing, ...generateDeviceSampleSymptoms(deviceUser.id)])
  }, [requireDeviceUser])

  // Memoised so pages that depend on these functions don't re-run effects every render
  const value = useMemo<DeviceStorageContextType>(() => ({
    isDeviceMode,
    enableDeviceMode,
    disableDeviceMode,
    clearDeviceData,
    user,
    loading: !hydrated,
    getSymptoms,
    addSymptom,
    updateSymptom,
    removeSymptom,
    loadSampleData,
  }), [isDeviceMode, enableDeviceMode, disableDeviceMode, clearDeviceData, user, hydrated, getSymptoms, addSymptom, updateSymptom, removeSymptom, loadSampleData])

  return (
    <DeviceStorageContext.Provider value={value}>
      {children}
    </DeviceStorageContext.Provider>
  )
}

export function useDeviceStorage() {
  const context = useContext(DeviceStorageContext)
  if (context === undefined) {
    throw new Error('useDeviceStorage must be used within a DeviceStorageProvider')
  }
  return context
}

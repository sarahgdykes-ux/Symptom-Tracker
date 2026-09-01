'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { DemoUser, isDemoMode, setDemoMode, getDemoUser, setDemoUser, clearDemoUser, getDemoSymptoms, setDemoSymptoms, addDemoSymptom, updateDemoSymptom, deleteDemoSymptom, generateDemoSymptoms, clearDemoData } from '@/lib/demoMode'

interface DemoAuthContextType {
  isDemo: boolean
  enableDemoMode: () => void
  disableDemoMode: () => void
  user: DemoUser | null
  loading: boolean
  signUp: (email: string, password: string) => Promise<{ error: string | null }>
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  getSymptoms: () => any[]
  addSymptom: (symptom: any) => Promise<any>
  updateSymptom: (id: string, symptom: any) => Promise<any>
  removeSymptom: (id: string) => Promise<boolean>
  loadSampleData: () => Promise<void>
}

const DemoAuthContext = createContext<DemoAuthContextType | undefined>(undefined)

export function DemoAuthProvider({ children }: { children: React.ReactNode }) {
  const [isDemo, setIsDemo] = useState(false)
  const [user, setUser] = useState<DemoUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const demo = isDemoMode()
    setIsDemo(demo)
    if (demo) {
      const demoUser = getDemoUser()
      setUser(demoUser)
    }
    setLoading(false)
  }, [])

  const enableDemoMode = () => {
    setDemoMode(true)
    setIsDemo(true)
  }

  const disableDemoMode = () => {
    setDemoMode(false)
    setIsDemo(false)
    setUser(null)
  }

  const signUp = async (email: string, password: string) => {
    if (!isDemo) {
      return { error: 'Demo mode is not enabled' }
    }

    const demoUser: DemoUser = {
      id: 'demo-user-' + Date.now(),
      email,
      name: email.split('@')[0],
    }

    setDemoUser(demoUser)
    setUser(demoUser)
    return { error: null }
  }

  const signIn = async (email: string, password: string) => {
    if (!isDemo) {
      return { error: 'Demo mode is not enabled' }
    }

    const demoUser: DemoUser = {
      id: 'demo-user-' + Date.now(),
      email,
      name: email.split('@')[0],
    }

    setDemoUser(demoUser)
    setUser(demoUser)
    return { error: null }
  }

  const signOut = async () => {
    clearDemoUser()
    setUser(null)
  }

  const getSymptoms = () => {
    if (!isDemo || !user) return []
    return getDemoSymptoms().filter(s => s.user_id === user.id)
  }

  const addSymptom = async (symptom: any) => {
    if (!isDemo || !user) {
      throw new Error('Demo mode not enabled or user not logged in')
    }
    return addDemoSymptom({ ...symptom, user_id: user.id })
  }

  const updateSymptom = async (id: string, symptom: any) => {
    if (!isDemo) {
      throw new Error('Demo mode not enabled')
    }
    return updateDemoSymptom(id, symptom)
  }

  const removeSymptom = async (id: string) => {
    if (!isDemo) {
      throw new Error('Demo mode not enabled')
    }
    return deleteDemoSymptom(id)
  }

  const loadSampleData = async () => {
    if (!isDemo || !user) return
    
    const existingSymptoms = getDemoSymptoms()
    if (existingSymptoms.length > 0) {
      return // Don't load sample data if user already has data
    }

    const sampleSymptoms = generateDemoSymptoms(user.id)
    setDemoSymptoms(sampleSymptoms)
  }

  return (
    <DemoAuthContext.Provider value={{
      isDemo,
      enableDemoMode,
      disableDemoMode,
      user,
      loading,
      signUp,
      signIn,
      signOut,
      getSymptoms,
      addSymptom,
      updateSymptom,
      removeSymptom,
      loadSampleData,
    }}>
      {children}
    </DemoAuthContext.Provider>
  )
}

export function useDemoAuth() {
  const context = useContext(DemoAuthContext)
  if (context === undefined) {
    throw new Error('useDemoAuth must be used within a DemoAuthProvider')
  }
  return context
}
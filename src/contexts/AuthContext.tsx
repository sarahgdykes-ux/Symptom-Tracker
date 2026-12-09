'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { User, Session, AuthError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { useDeviceStorage } from '@/contexts/DeviceStorageContext'

interface AuthContextType {
  user: User | null
  session: Session | null
  /** True until both the Supabase session and device-mode state have been read. */
  loading: boolean
  signUp: (email: string, password: string) => Promise<{ error: AuthError | null; needsConfirmation: boolean }>
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>
  signOut: () => Promise<void>
  /** On-device mode state comes from DeviceStorageContext so there is only one source of truth. */
  isDeviceMode: boolean
  enableDeviceMode: () => void
  disableDeviceMode: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const device = useDeviceStorage()
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  // Only wait for a session when a database is configured
  const [supabaseLoading, setSupabaseLoading] = useState(() => supabase !== null)

  useEffect(() => {
    if (!supabase) return

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      setSupabaseLoading(false)
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      setSupabaseLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signUp = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { error: { message: 'Supabase not configured' } as AuthError, needsConfirmation: false }
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    })
    // When email confirmation is switched on, Supabase creates the account but
    // returns no session until the user clicks the link in their email.
    return { error, needsConfirmation: !error && !data.session }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { error: { message: 'Supabase not configured' } as AuthError }
    }
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    return { error }
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
  }, [])

  const loading = supabaseLoading || device.loading
  const { isDeviceMode, enableDeviceMode, disableDeviceMode } = device

  // Memoised so pages that depend on this context don't re-run effects every render
  const value = useMemo<AuthContextType>(() => ({
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
    isDeviceMode,
    enableDeviceMode,
    disableDeviceMode,
  }), [user, session, loading, signUp, signIn, signOut, isDeviceMode, enableDeviceMode, disableDeviceMode])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

/**
 * For pages that need a signed-in user (Supabase or device).
 * Sends anyone who isn't signed in back to the landing page instead of leaving
 * them on a loading spinner. `ready` is true once there is a user to load data for.
 */
export function useRequireAuth() {
  const auth = useAuth()
  const device = useDeviceStorage()
  const router = useRouter()
  const signedIn = !!auth.user || (auth.isDeviceMode && !!device.user)

  useEffect(() => {
    if (!auth.loading && !signedIn) {
      router.replace('/')
    }
  }, [auth.loading, signedIn, router])

  return { ...auth, ready: !auth.loading && signedIn }
}

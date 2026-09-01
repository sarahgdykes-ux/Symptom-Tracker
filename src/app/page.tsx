'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useDemoAuth } from '@/contexts/DemoAuthContext'
import { supabase } from '@/lib/supabase'
import { Symptom } from '@/types/symptom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'

export const dynamic = 'force-dynamic'

export default function LandingPage() {
  const { user, isDemo, enableDemoMode } = useAuth()
  const demoAuth = useDemoAuth()
  const router = useRouter()
  const [symptoms, setSymptoms] = useState<Symptom[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (user || (isDemo && demoAuth.user)) {
      // User is logged in, redirect to dashboard
      fetchSymptoms()
    } else {
      setLoading(false)
    }
  }, [user, isDemo, demoAuth.user])

  const fetchSymptoms = async () => {
    try {
      setLoading(true)
      
      if (isDemo) {
        setSymptoms(demoAuth.getSymptoms() as any[])
      } else if (supabase) {
        const { data, error } = await supabase
          .from('symptoms')
          .select('*')
          .order('date', { ascending: false })
          .limit(5)

        if (error) throw error
        setSymptoms(data || [])
      }
    } catch (err) {
      setError('Failed to load symptoms')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDemoMode = () => {
    enableDemoMode()
    // Will redirect to signup page
  }

  const handleLoadSampleData = async () => {
    try {
      await demoAuth.loadSampleData()
      fetchSymptoms()
    } catch (err) {
      setError('Failed to load sample data')
      console.error(err)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // If user is logged in, show dashboard
  if (user || (isDemo && demoAuth.user)) {
    const recentSymptoms = symptoms.slice(0, 5)
    const totalSymptoms = symptoms.length
    const uniqueSymptoms = [...new Set(symptoms.map(s => s.symptom))].length

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Welcome back</h1>
            <p className="text-gray-600 mt-2">Track your symptoms and identify patterns</p>
            {isDemo && (
              <Badge variant="secondary" className="mt-2">Demo Mode</Badge>
            )}
          </div>
          <Button onClick={() => router.push('/add')}>
            Log a Symptom
          </Button>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Total Symptoms</CardTitle>
              <CardDescription>All time entries</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">{totalSymptoms}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Unique Symptoms</CardTitle>
              <CardDescription>Different types tracked</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{uniqueSymptoms}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button onClick={() => router.push('/add')} className="w-full">
                Log a Symptom
              </Button>
              <Button onClick={() => router.push('/doctor-prep')} variant="outline" className="w-full">
                Doctor Visit Prep
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Symptoms</CardTitle>
              <CardDescription>Your latest entries</CardDescription>
            </CardHeader>
            <CardContent>
              {recentSymptoms.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">No symptoms logged yet</p>
                  <div className="flex gap-4 justify-center">
                    <Button onClick={() => router.push('/add')}>
                      Add your first symptom
                    </Button>
                    {isDemo && (
                      <Button onClick={handleLoadSampleData} variant="outline">
                        Load sample data
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentSymptoms.map((symptom) => (
                    <div key={symptom.id} className="border-b border-gray-100 pb-4 last:border-0">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-medium text-gray-900">{symptom.symptom}</h4>
                          <p className="text-sm text-gray-500">{symptom.date}</p>
                        </div>
                        <Badge variant={
                          symptom.severity <= 2 ? 'secondary' : 
                          symptom.severity <= 3 ? 'default' : 'destructive'
                        }>
                          {symptom.severity}/5
                        </Badge>
                      </div>
                      {symptom.notes && (
                        <p className="text-sm text-gray-600 mt-2">{symptom.notes}</p>
                      )}
                    </div>
                  ))}
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => router.push('/history')}
                  >
                    View All History
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Getting Started</CardTitle>
              <CardDescription>How to use the symptom tracker</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">1</div>
                <div>
                  <h4 className="font-medium">Log symptoms regularly</h4>
                  <p className="text-sm text-gray-600">Record symptoms as they occur with details like severity and time</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">2</div>
                <div>
                  <h4 className="font-medium">Review your history</h4>
                  <p className="text-sm text-gray-600">Look at your symptom history to identify patterns over time</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">3</div>
                <div>
                  <h4 className="font-medium">Get AI insights</h4>
                  <p className="text-sm text-gray-600">Use AI-powered pattern detection to discover trends in your data</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">4</div>
                <div>
                  <h4 className="font-medium">Prepare for doctor visits</h4>
                  <p className="text-sm text-gray-600">Generate summaries to share with healthcare professionals</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Landing page for non-logged in users
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">Symptom Tracker</h1>
          <p className="text-xl text-gray-600">Track your health, identify patterns, prepare for doctor visits</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Demo Mode Card */}
          <Card className="border-2 border-blue-200 hover:border-blue-400 transition-colors">
            <CardHeader>
              <CardTitle className="text-2xl">🎮 Try Demo Mode</CardTitle>
              <CardDescription>
                Experience the full application without any setup. Perfect for testing and exploration.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✅ No account required</li>
                <li>✅ Works offline (local storage)</li>
                <li>✅ Full feature access</li>
                <li>✅ Sample data available</li>
                <li>✅ Data stays on your device</li>
              </ul>
              <Button onClick={handleDemoMode} className="w-full" size="lg">
                Start Demo Mode
              </Button>
              <p className="text-xs text-gray-500 text-center">
                Your data will be stored locally in your browser
              </p>
            </CardContent>
          </Card>

          {/* Real App Card */}
          <Card className="border-2 border-green-200 hover:border-green-400 transition-colors">
            <CardHeader>
              <CardTitle className="text-2xl">🔐 Use Real App</CardTitle>
              <CardDescription>
                Create an account to securely store your data in the cloud with Supabase.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✅ Secure cloud storage</li>
                <li>✅ Access from any device</li>
                <li>✅ Data backup & sync</li>
                <li>✅ Multi-device support</li>
                <li>✅ Enterprise-grade security</li>
              </ul>
              <div className="space-y-2">
                <Button onClick={() => router.push('/auth/signup')} className="w-full" size="lg">
                  Create Account
                </Button>
                <Button onClick={() => router.push('/auth/login')} variant="outline" className="w-full" size="lg">
                  Sign In
                </Button>
              </div>
              <p className="text-xs text-gray-500 text-center">
                Requires Supabase configuration
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-12 text-center">
          <p className="text-gray-500 text-sm">
            Built with Next.js, TypeScript, and Supabase • Your data is private and secure
          </p>
        </div>
      </div>
    </div>
  )
}
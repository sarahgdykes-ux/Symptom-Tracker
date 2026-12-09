'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useDeviceStorage } from '@/contexts/DeviceStorageContext'
import { useSymptoms } from '@/hooks/useSymptoms'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'

export const dynamic = 'force-dynamic'

export default function LandingPage() {
  const { user, isDeviceMode, enableDeviceMode, loading: authLoading } = useAuth()
  const device = useDeviceStorage()
  const router = useRouter()
  const [sampleDataError, setSampleDataError] = useState<string | null>(null)

  const signedIn = !!user || (isDeviceMode && !!device.user)
  // Loads every entry so the totals are real; only the first 5 are listed
  const { symptoms, loading, error: loadError, reload } = useSymptoms(!authLoading && signedIn)
  const error = sampleDataError ?? loadError

  // Account storage is only offered once Supabase is configured
  const accountStorageAvailable = !!supabase

  // Chooses on-device storage and opens the dashboard
  const handleUseOnDevice = () => {
    enableDeviceMode()
  }

  const handleLoadSampleData = async () => {
    try {
      setSampleDataError(null)
      await device.loadSampleData()
      reload()
    } catch (err) {
      setSampleDataError('Failed to load sample data')
      console.error(err)
    }
  }

  // Signed-out visitors see the landing page as soon as sign-in state is known
  if (authLoading || (signedIn && loading)) {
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
  if (signedIn) {
    const recentSymptoms = symptoms.slice(0, 5)
    const totalSymptoms = symptoms.length
    const uniqueSymptoms = [...new Set(symptoms.map(s => s.symptom))].length

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Welcome back</h1>
            <p className="text-gray-600 mt-2">Track your symptoms and identify patterns</p>
            {isDeviceMode && (
              <Badge variant="secondary" className="mt-2">Saved on this device</Badge>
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
                    {isDeviceMode && (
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
                  <h4 className="font-medium">See pattern insights</h4>
                  <p className="text-sm text-gray-600">Automatic summaries of trends in your entries. These are observations, not a diagnosis</p>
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

        <p className="text-center text-gray-700 mb-6">Choose where your symptom entries are saved. You can use either option without the other.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* On this device: entries live only in this browser's storage */}
          <Card className="border-2 border-blue-200 hover:border-blue-400 transition-colors">
            <CardHeader>
              <CardTitle className="text-2xl">📱 Keep it on this device</CardTitle>
              <CardDescription>
                No account needed. Entries are saved in this browser only.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✅ Nothing is sent to a server, including insights and doctor summaries</li>
                <li>✅ Works without an account</li>
                <li>⚠️ Not available on your other devices</li>
                <li>⚠️ Clearing your browser data deletes your entries; export a CSV to keep a copy</li>
                <li>⚠️ Anyone using this browser can see them, so avoid shared computers</li>
              </ul>
              <Button onClick={handleUseOnDevice} className="w-full" size="lg">
                Use on this device
              </Button>
            </CardContent>
          </Card>

          {/* Account: entries saved in the Supabase database */}
          <Card className="border-2 border-green-200 hover:border-green-400 transition-colors">
            <CardHeader>
              <CardTitle className="text-2xl">☁️ Save to my account</CardTitle>
              <CardDescription>
                Entries are saved in a database linked to your account.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✅ Sign in from any device to see your entries</li>
                <li>✅ Each account can only read its own entries</li>
                <li>⚠️ Your entries are stored on the database server</li>
              </ul>
              {accountStorageAvailable ? (
                <div className="space-y-2">
                  <Button onClick={() => router.push('/auth/signup')} className="w-full" size="lg">
                    Create Account
                  </Button>
                  <Button onClick={() => router.push('/auth/login')} variant="outline" className="w-full" size="lg">
                    Sign In
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Button className="w-full" size="lg" disabled>
                    Create Account
                  </Button>
                  <p className="text-xs text-gray-500 text-center">
                    Account storage isn&apos;t set up yet. See SETUP.md to connect a database.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-12 text-center">
          <p className="text-gray-500 text-sm">
            Built with Next.js, TypeScript, and Supabase
          </p>
        </div>
      </div>
    </div>
  )
}
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Symptom } from '@/types/symptom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'

export const dynamic = 'force-dynamic'

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [symptoms, setSymptoms] = useState<Symptom[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sampleDataLoading, setSampleDataLoading] = useState(false)
  const [sampleDataSuccess, setSampleDataSuccess] = useState(false)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login')
      return
    }

    if (user) {
      fetchSymptoms()
    }
  }, [user, authLoading, router])

  const fetchSymptoms = async () => {
    try {
      setLoading(true)
      if (!supabase) {
        setError('Supabase not configured')
        return
      }
      const { data, error } = await supabase
        .from('symptoms')
        .select('*')
        .order('date', { ascending: false })
        .limit(5)

      if (error) throw error
      setSymptoms(data || [])
    } catch (err) {
      setError('Failed to load symptoms')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const loadSampleData = async () => {
    try {
      setSampleDataLoading(true)
      const response = await fetch('/api/sample-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user?.id }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to load sample data')
      }

      const data = await response.json()
      setSampleDataSuccess(true)
      fetchSymptoms() // Refresh the data
    } catch (err: any) {
      setError(err.message || 'Failed to load sample data')
    } finally {
      setSampleDataLoading(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  const recentSymptoms = symptoms.slice(0, 5)
  const totalSymptoms = symptoms.length
  const uniqueSymptoms = [...new Set(symptoms.map(s => s.symptom))].length

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Welcome back</h1>
        <p className="text-gray-600 mt-2">Track your symptoms and identify patterns</p>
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
                  <Button 
                    onClick={loadSampleData} 
                    variant="outline"
                    disabled={sampleDataLoading}
                  >
                    {sampleDataLoading ? 'Loading sample data...' : 'Load sample data'}
                  </Button>
                </div>
                {sampleDataSuccess && (
                  <p className="text-green-600 mt-4 text-sm">Sample data loaded successfully!</p>
                )}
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
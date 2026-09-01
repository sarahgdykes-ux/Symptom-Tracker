'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useDemoAuth } from '@/contexts/DemoAuthContext'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

export default function PatternsPage() {
  const { user, isDemo } = useAuth()
  const demoAuth = useDemoAuth()
  const [insights, setInsights] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasData, setHasData] = useState(true)

  useEffect(() => {
    if (user || isDemo) {
      fetchInsights()
    }
  }, [user, isDemo])

  const fetchInsights = async () => {
    try {
      setLoading(true)
      setError(null)

      let symptomsData

      if (isDemo) {
        symptomsData = demoAuth.getSymptoms()
      } else {
        // For real app, we'll use the API route with the symptoms data
        if (!supabase) {
          setError('Supabase not configured')
          return
        }

        const { data } = await supabase
          .from('symptoms')
          .select('*')
          .eq('user_id', user?.id)
          .order('date', { ascending: false })

        symptomsData = data || []
      }

      if (!symptomsData || symptomsData.length === 0) {
        setInsights('No symptom data available for analysis. Please log some symptoms first.')
        setHasData(false)
        return
      }

      // Call the API with symptoms data directly
      const response = await fetch('/api/ai-insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ symptoms: symptomsData }),
      })

      if (!response.ok) {
        throw new Error('Failed to fetch insights')
      }

      const data = await response.json()
      setInsights(data.insights)
      setHasData(data.hasData)
    } catch (err) {
      setError('Failed to generate pattern insights')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Analyzing your patterns...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Pattern Insights</h1>
        <p className="text-gray-600 mt-2">AI-powered analysis of your symptom patterns</p>
        {isDemo && (
          <Badge variant="secondary" className="mt-2">Demo Mode</Badge>
        )}
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!hasData ? (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-gray-500 mb-4">
              Not enough data to generate pattern insights. Please log more symptoms to enable AI analysis.
            </p>
            <Button onClick={() => window.location.href = '/add'}>
              Log a Symptom
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Your Pattern Analysis</CardTitle>
            <CardDescription>
              Based on your logged symptom data, here are the patterns we've identified:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="prose max-w-none">
              {insights?.split('\n\n').map((paragraph, index) => (
                <p key={index} className="mb-4 text-gray-700 leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h4 className="font-semibold text-yellow-900 mb-2">Important Disclaimer</h4>
              <p className="text-sm text-yellow-800">
                These insights are based solely on your logged symptom data and are for informational purposes only. 
                They do not constitute medical advice, diagnosis, or treatment. Always consult with a qualified healthcare 
                professional for medical concerns. The patterns identified here are observations from your data and may not 
                indicate causation.
              </p>
            </div>

            <div className="mt-6 flex gap-4">
              <Button onClick={fetchInsights} variant="outline">
                Refresh Analysis
              </Button>
              <Button onClick={() => window.location.href = '/doctor-prep'}>
                Generate Doctor Visit Prep
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
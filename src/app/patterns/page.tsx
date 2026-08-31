'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

export const dynamic = 'force-dynamic'

export default function PatternsPage() {
  const { user } = useAuth()
  const [insights, setInsights] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasData, setHasData] = useState(true)

  useEffect(() => {
    if (user) {
      fetchInsights()
    }
  }, [user])

  const fetchInsights = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('/api/ai-insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user?.id }),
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
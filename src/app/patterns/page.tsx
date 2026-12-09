'use client'

import { useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useRequireAuth } from '@/contexts/AuthContext'
import { useSymptoms } from '@/hooks/useSymptoms'
import { getPatternInsights } from '@/lib/analysis'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

export default function PatternsPage() {
  const { isDeviceMode, ready } = useRequireAuth()
  const router = useRouter()
  const { symptoms, loading, error: loadError, reload } = useSymptoms(ready)

  // Analysed here in the browser: the data isn't sent to any server
  const result = useMemo(() => getPatternInsights(symptoms), [symptoms])
  const insights = 'text' in result ? result.text : null
  const hasData = 'text' in result ? result.hasData : false
  const error = loadError ?? ('error' in result ? 'Failed to generate pattern insights' : null)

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
        <p className="text-gray-600 mt-2">Automatic analysis of patterns in your logged symptoms</p>
        {isDeviceMode && (
          <Badge variant="secondary" className="mt-2">Saved on this device</Badge>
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
              Not enough data to generate pattern insights. Please log more symptoms first.
            </p>
            <Button onClick={() => router.push('/add')}>
              Log a Symptom
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Your Pattern Analysis</CardTitle>
            <CardDescription>
              Based on your logged symptom data, here are the patterns we&apos;ve identified:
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
              <Button onClick={reload} variant="outline">
                Refresh Analysis
              </Button>
              <Button onClick={() => router.push('/doctor-prep')}>
                Generate Doctor Visit Prep
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
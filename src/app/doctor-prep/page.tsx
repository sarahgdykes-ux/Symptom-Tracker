'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useDemoAuth } from '@/contexts/DemoAuthContext'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'

export const dynamic = 'force-dynamic'

export default function DoctorPrepPage() {
  const { user, isDemo } = useAuth()
  const demoAuth = useDemoAuth()
  const [summary, setSummary] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hasData, setHasData] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (user || isDemo) {
      fetchSummary()
    }
  }, [user, isDemo])

  const fetchSummary = async () => {
    try {
      setLoading(true)
      setError(null)

      let symptomsData

      if (isDemo) {
        symptomsData = demoAuth.getSymptoms()
      } else {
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
        setSummary('No symptom data available for doctor visit preparation. Please log some symptoms first.')
        setHasData(false)
        return
      }

      const response = await fetch('/api/doctor-prep', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ symptoms: symptomsData }),
      })

      if (!response.ok) {
        throw new Error('Failed to fetch summary')
      }

      const data = await response.json()
      setSummary(data.summary)
      setHasData(data.hasData)
    } catch (err) {
      setError('Failed to generate doctor visit preparation')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = () => {
    if (summary) {
      navigator.clipboard.writeText(summary)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const downloadAsText = () => {
    if (summary) {
      const blob = new Blob([summary], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `doctor-visit-prep-${new Date().toISOString().split('T')[0]}.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Preparing your summary...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Doctor Visit Prep</h1>
        <p className="text-gray-600 mt-2">Generate a summary to share with your healthcare professional</p>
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
              Not enough data to generate a doctor visit summary. Please log more symptoms first.
            </p>
            <Button onClick={() => window.location.href = '/add'}>
              Log a Symptom
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="view" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="view">View Summary</TabsTrigger>
            <TabsTrigger value="export">Export Options</TabsTrigger>
          </TabsList>

          <TabsContent value="view" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Your Doctor Visit Summary</CardTitle>
                <CardDescription>
                  This summary is based on your logged symptom data and is designed to help you have productive conversations with your healthcare provider.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="prose max-w-none bg-gray-50 p-6 rounded-lg">
                  {summary?.split('\n').map((line, index) => {
                    if (line.startsWith('# ')) {
                      return <h2 key={index} className="text-xl font-bold mt-4 mb-2">{line.slice(2)}</h2>
                    } else if (line.startsWith('## ')) {
                      return <h3 key={index} className="text-lg font-semibold mt-3 mb-2">{line.slice(3)}</h3>
                    } else if (line.startsWith('### ')) {
                      return <h4 key={index} className="text-md font-medium mt-2 mb-1">{line.slice(4)}</h4>
                    } else if (line.startsWith('- ')) {
                      return <li key={index} className="ml-4">{line.slice(2)}</li>
                    } else if (line.match(/^\d+\./)) {
                      return <li key={index} className="ml-4 list-decimal">{line}</li>
                    } else if (line.startsWith('**')) {
                      return <p key={index} className="font-semibold">{line.replace(/\*\*/g, '')}</p>
                    } else if (line.startsWith('*')) {
                      return <p key={index} className="text-sm text-gray-600 italic">{line.slice(1)}</p>
                    } else if (line === '---') {
                      return <hr key={index} className="my-4" />
                    } else if (line.trim() === '') {
                      return <br key={index} />
                    } else {
                      return <p key={index}>{line}</p>
                    }
                  })}
                </div>

                <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <h4 className="font-semibold text-yellow-900 mb-2">Important Note</h4>
                  <p className="text-sm text-yellow-800">
                    This summary is based on your self-reported data and is intended to help facilitate discussions with your healthcare provider. 
                    It does not constitute medical advice, diagnosis, or treatment. Always share complete and accurate information with your healthcare provider.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="export" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Export Summary</CardTitle>
                <CardDescription>
                  Choose how you'd like to export your doctor visit preparation summary
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button onClick={copyToClipboard} className="w-full" variant="outline">
                    {copied ? '✓ Copied to Clipboard' : '📋 Copy to Clipboard'}
                  </Button>
                  <Button onClick={downloadAsText} className="w-full" variant="outline">
                    📥 Download as Text File
                  </Button>
                </div>

                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="font-semibold text-blue-900 mb-2">Tips for Your Doctor Visit</h4>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Review this summary before your appointment</li>
                    <li>• Bring a printed copy or have it accessible on your phone</li>
                    <li>• Be prepared to discuss any patterns or concerns</li>
                    <li>• Take notes during your appointment</li>
                    <li>• Ask questions about anything you don't understand</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
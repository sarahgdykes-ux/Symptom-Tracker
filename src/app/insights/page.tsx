'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useDemoAuth } from '@/contexts/DemoAuthContext'
import { supabase } from '@/lib/supabase'
import { Symptom } from '@/types/symptom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

export const dynamic = 'force-dynamic'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

export default function InsightsPage() {
  const { user, isDemo } = useAuth()
  const demoAuth = useDemoAuth()
  const [symptoms, setSymptoms] = useState<Symptom[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (user || isDemo) {
      fetchSymptoms()
    }
  }, [user, isDemo])

  const fetchSymptoms = async () => {
    try {
      setLoading(true)
      
      if (isDemo) {
        const demoSymptoms = useDemoAuth().getSymptoms()
        setSymptoms(demoSymptoms as any[])
      } else if (supabase) {
        const { data, error } = await supabase
          .from('symptoms')
          .select('*')
          .order('date', { ascending: true })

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

  // Calculate symptom frequency
  const getSymptomFrequency = () => {
    const frequency: Record<string, number> = {}
    symptoms.forEach(s => {
      frequency[s.symptom] = (frequency[s.symptom] || 0) + 1
    })
    return Object.entries(frequency)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }

  // Calculate severity trend over time
  const getSeverityTrend = () => {
    const trend = symptoms.map(s => ({
      date: s.date,
      severity: s.severity,
      symptom: s.symptom,
    }))
    return trend
  }

  // Calculate time of day patterns
  const getTimeOfDayPatterns = () => {
    const patterns: Record<string, number> = {}
    symptoms.forEach(s => {
      if (s.time_of_day) {
        patterns[s.time_of_day] = (patterns[s.time_of_day] || 0) + 1
      }
    })
    return Object.entries(patterns)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }

  // Calculate average severity by symptom
  const getAverageSeverityBySymptom = () => {
    const severityBySymptom: Record<string, { total: number; count: number }> = {}
    symptoms.forEach(s => {
      if (!severityBySymptom[s.symptom]) {
        severityBySymptom[s.symptom] = { total: 0, count: 0 }
      }
      severityBySymptom[s.symptom].total += s.severity
      severityBySymptom[s.symptom].count += 1
    })
    return Object.entries(severityBySymptom)
      .map(([name, data]) => ({
        name,
        average: (data.total / data.count).toFixed(1),
      }))
      .sort((a, b) => parseFloat(b.average) - parseFloat(a.average))
  }

  // Calculate weekly patterns
  const getWeeklyPatterns = () => {
    const weeklyData: Record<string, number> = {}
    symptoms.forEach(s => {
      const date = new Date(s.date)
      const weekStart = new Date(date)
      weekStart.setDate(date.getDate() - date.getDay())
      const weekKey = weekStart.toISOString().split('T')[0]
      weeklyData[weekKey] = (weeklyData[weekKey] || 0) + 1
    })
    return Object.entries(weeklyData)
      .map(([week, count]) => ({ week, count }))
      .sort((a, b) => new Date(a.week).getTime() - new Date(b.week).getTime())
  }

  const symptomFrequency = getSymptomFrequency()
  const severityTrend = getSeverityTrend()
  const timeOfDayPatterns = getTimeOfDayPatterns()
  const averageSeverityBySymptom = getAverageSeverityBySymptom()
  const weeklyPatterns = getWeeklyPatterns()

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading insights...</p>
        </div>
      </div>
    )
  }

  if (symptoms.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Insights</h1>
          <p className="text-gray-600 mt-2">Visualize your symptom patterns</p>
        </div>
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-gray-500 mb-4">
              Not enough data to generate insights. Log more symptoms to see patterns.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Insights</h1>
        <p className="text-gray-600 mt-2">Visualize your symptom patterns and trends</p>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="frequency" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4">
          <TabsTrigger value="frequency">Frequency</TabsTrigger>
          <TabsTrigger value="severity">Severity</TabsTrigger>
          <TabsTrigger value="patterns">Patterns</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
        </TabsList>

        <TabsContent value="frequency" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Symptom Frequency</CardTitle>
                <CardDescription>How often each symptom occurs</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={symptomFrequency}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Symptom Distribution</CardTitle>
                <CardDescription>Percentage of each symptom type</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={symptomFrequency}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${percent ? (percent * 100).toFixed(0) : 0}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="count"
                    >
                      {symptomFrequency.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="severity" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Severity Trend Over Time</CardTitle>
              <CardDescription>Track how symptom severity changes</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={severityTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis domain={[1, 5]} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="severity" stroke="#3b82f6" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Average Severity by Symptom</CardTitle>
              <CardDescription>Which symptoms tend to be most severe</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={averageSeverityBySymptom}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis domain={[1, 5]} />
                  <Tooltip />
                  <Bar dataKey="average" fill="#ef4444" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="patterns" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Time of Day Patterns</CardTitle>
                <CardDescription>When symptoms typically occur</CardDescription>
              </CardHeader>
              <CardContent>
                {timeOfDayPatterns.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={timeOfDayPatterns}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill="#10b981" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-gray-500 text-center py-8">No time of day data available</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Weekly Patterns</CardTitle>
                <CardDescription>Symptom frequency by week</CardDescription>
              </CardHeader>
              <CardContent>
                {weeklyPatterns.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={weeklyPatterns}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="week" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" stroke="#f59e0b" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-gray-500 text-center py-8">Not enough weekly data available</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="trends" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Overall Trend Analysis</CardTitle>
              <CardDescription>Summary of your symptom patterns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h4 className="font-semibold text-blue-900">Most Common</h4>
                    <p className="text-2xl font-bold text-blue-600">
                      {symptomFrequency[0]?.name || 'N/A'}
                    </p>
                    <p className="text-sm text-blue-700">
                      {symptomFrequency[0]?.count || 0} occurrences
                    </p>
                  </div>
                  <div className="bg-red-50 p-4 rounded-lg">
                    <h4 className="font-semibold text-red-900">Highest Severity</h4>
                    <p className="text-2xl font-bold text-red-600">
                      {averageSeverityBySymptom[0]?.name || 'N/A'}
                    </p>
                    <p className="text-sm text-red-700">
                      Avg: {averageSeverityBySymptom[0]?.average || 0}/5
                    </p>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h4 className="font-semibold text-green-900">Total Entries</h4>
                    <p className="text-2xl font-bold text-green-600">{symptoms.length}</p>
                    <p className="text-sm text-green-700">All symptoms logged</p>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-2">Key Insights</h4>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li>• You have logged {symptoms.length} symptoms across {symptomFrequency.length} different types</li>
                    <li>• Your most frequent symptom is "{symptomFrequency[0]?.name}" with {symptomFrequency[0]?.count} occurrences</li>
                    <li>• The symptom with highest average severity is "{averageSeverityBySymptom[0]?.name}" at {averageSeverityBySymptom[0]?.average}/5</li>
                    {timeOfDayPatterns.length > 0 && (
                      <li>• Symptoms are most commonly reported in the "{timeOfDayPatterns[0]?.name}"</li>
                    )}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useDemoAuth } from '@/contexts/DemoAuthContext'
import { supabase } from '@/lib/supabase'
import { Symptom, SymptomFormData } from '@/types/symptom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { exportToCSV, downloadCSV, parseCSV, validateCSVStructure } from '@/lib/csvUtils'

export const dynamic = 'force-dynamic'

export default function HistoryPage() {
  const { user, isDemo } = useAuth()
  const demoAuth = useDemoAuth()
  const router = useRouter()
  const [symptoms, setSymptoms] = useState<Symptom[]>([])
  const [filteredSymptoms, setFilteredSymptoms] = useState<Symptom[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterSymptom, setFilterSymptom] = useState('all')
  const [filterDate, setFilterDate] = useState('')
  const [sortBy, setSortBy] = useState('date-desc')
  const [selectedSymptom, setSelectedSymptom] = useState<Symptom | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [importErrors, setImportErrors] = useState<string[]>([])
  const [importSuccess, setImportSuccess] = useState(false)
  const [importing, setImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (user || isDemo) {
      fetchSymptoms()
    }
  }, [user, isDemo])

  useEffect(() => {
    filterAndSortSymptoms()
  }, [symptoms, searchTerm, filterSymptom, filterDate, sortBy])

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

  const filterAndSortSymptoms = () => {
    let filtered = [...symptoms]

    // Search
    if (searchTerm) {
      filtered = filtered.filter(s =>
        s.symptom.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.notes && s.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (s.medication && s.medication.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    }

    // Filter by symptom type
    if (filterSymptom !== 'all') {
      filtered = filtered.filter(s => s.symptom === filterSymptom)
    }

    // Filter by date
    if (filterDate) {
      filtered = filtered.filter(s => s.date === filterDate)
    }

    // Sort
    switch (sortBy) {
      case 'date-desc':
        filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        break
      case 'date-asc':
        filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        break
      case 'severity-desc':
        filtered.sort((a, b) => b.severity - a.severity)
        break
      case 'severity-asc':
        filtered.sort((a, b) => a.severity - b.severity)
        break
    }

    setFilteredSymptoms(filtered)
  }

  const handleDelete = async () => {
    if (!selectedSymptom) return

    try {
      if (isDemo) {
        await demoAuth.removeSymptom(selectedSymptom.id)
      } else if (supabase) {
        const { error } = await supabase
          .from('symptoms')
          .delete()
          .eq('id', selectedSymptom.id)

        if (error) throw error
      }

      setSymptoms(symptoms.filter(s => s.id !== selectedSymptom.id))
      setDeleteDialogOpen(false)
      setSelectedSymptom(null)
    } catch (err) {
      setError('Failed to delete symptom')
      console.error(err)
    }
  }

  const handleEdit = () => {
    if (selectedSymptom) {
      router.push(`/edit/${selectedSymptom.id}`)
    }
  }

  const handleExport = () => {
    try {
      const csv = exportToCSV(filteredSymptoms)
      const filename = `symptoms-export-${new Date().toISOString().split('T')[0]}.csv`
      downloadCSV(csv, filename)
    } catch (err) {
      setError('Failed to export data')
      console.error(err)
    }
  }

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!user && !isDemo) {
      setImportErrors(['You must be logged in to import symptoms'])
      return
    }

    try {
      setImporting(true)
      setImportErrors([])
      setImportSuccess(false)

      const text = await file.text()
      
      // Validate structure
      const structureValidation = validateCSVStructure(text)
      if (!structureValidation.valid) {
        setImportErrors([structureValidation.error || 'Invalid CSV structure'])
        setImporting(false)
        return
      }

      // Parse CSV
      const { data, errors } = await parseCSV(text)
      
      if (errors.length > 0) {
        setImportErrors(errors)
      }

      if (data.length === 0) {
        setImportErrors(['No valid data found in CSV file'])
        setImporting(false)
        return
      }

      // Import to database
      if (isDemo) {
        // Demo mode import
        for (const row of data) {
          await demoAuth.addSymptom({
            ...row,
            user_id: demoAuth.user?.id || '',
          })
        }
        setImportSuccess(true)
        setImportDialogOpen(false)
        fetchSymptoms()
      } else {
        if (!supabase) {
          setImportErrors(['Supabase not configured'])
          setImporting(false)
          return
        }

        const supabaseClient = supabase
        const importPromises = data.map(async (row: SymptomFormData) => {
          const { error } = await supabaseClient.from('symptoms').insert({
            user_id: user?.id,
            date: row.date,
            symptom: row.symptom,
            severity: row.severity,
            notes: row.notes || null,
            medication: row.medication || null,
            dosage: row.dosage || null,
            time_of_day: row.time_of_day || null,
            sleep_hours: row.sleep_hours || null,
            mood: row.mood || null,
            weather: row.weather || null,
            location: row.location || null,
            meals: row.meals || null,
          })
          return error
        })

        const importResults = await Promise.all(importPromises)
        const failedImports = importResults.filter(r => r !== null)

        if (failedImports.length > 0) {
          setImportErrors([`Failed to import ${failedImports.length} records`])
        } else {
          setImportSuccess(true)
          setImportDialogOpen(false)
          fetchSymptoms()
        }
      }
    } catch (err) {
      setImportErrors(['Failed to process CSV file'])
      console.error(err)
    } finally {
      setImporting(false)
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const uniqueSymptoms = [...new Set(symptoms.map(s => s.symptom))]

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Symptom History</h1>
        <p className="text-gray-600 mt-2">View and manage your symptom records</p>
        {isDemo && (
          <Badge variant="secondary" className="mt-2">Demo Mode</Badge>
        )}
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card className="mb-6">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Filter & Search</CardTitle>
              <CardDescription>Find specific symptom records</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleExport} variant="outline" size="sm">
                Export CSV
              </Button>
              <Button onClick={() => setImportDialogOpen(true)} variant="outline" size="sm">
                Import CSV
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Input
                placeholder="Search symptoms..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div>
              <Select value={filterSymptom} onValueChange={(value) => setFilterSymptom(value || 'all')}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by symptom" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Symptoms</SelectItem>
                  {uniqueSymptoms.map(symptom => (
                    <SelectItem key={symptom} value={symptom}>{symptom}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
              />
            </div>
            <div>
              <Select value={sortBy} onValueChange={(value) => setSortBy(value || 'date-desc')}>
                <SelectTrigger>
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date-desc">Date (Newest)</SelectItem>
                  <SelectItem value="date-asc">Date (Oldest)</SelectItem>
                  <SelectItem value="severity-desc">Severity (High to Low)</SelectItem>
                  <SelectItem value="severity-asc">Severity (Low to High)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {filteredSymptoms.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-gray-500 mb-4">
              {symptoms.length === 0 ? 'No symptoms logged yet' : 'No symptoms match your filters'}
            </p>
            {symptoms.length === 0 && (
              <Button onClick={() => router.push('/add')}>
                Add your first symptom
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredSymptoms.map((symptom) => (
            <Card key={symptom.id}>
              <CardContent className="pt-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">{symptom.symptom}</h3>
                      <Badge variant={
                        symptom.severity <= 2 ? 'secondary' : 
                        symptom.severity <= 3 ? 'default' : 'destructive'
                      }>
                        {symptom.severity}/5
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{symptom.date}</p>
                    {symptom.notes && (
                      <p className="text-gray-700 mb-2">{symptom.notes}</p>
                    )}
                    <div className="flex flex-wrap gap-2 text-sm text-gray-500">
                      {symptom.medication && (
                        <span>💊 {symptom.medication} {symptom.dosage && `(${symptom.dosage})`}</span>
                      )}
                      {symptom.time_of_day && (
                        <span>🕐 {symptom.time_of_day}</span>
                      )}
                      {symptom.sleep_hours && (
                        <span>😴 {symptom.sleep_hours}h sleep</span>
                      )}
                      {symptom.mood && (
                        <span>😊 {symptom.mood}</span>
                      )}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <Button variant="outline" size="sm">
                        Actions
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={() => {
                        setSelectedSymptom(symptom)
                        setEditDialogOpen(true)
                      }}>
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => {
                        setSelectedSymptom(symptom)
                        setDeleteDialogOpen(true)
                      }} className="text-red-600">
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Symptom</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this symptom record? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Symptom</DialogTitle>
            <DialogDescription>
              Edit this symptom record in the dedicated edit page.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEdit}>
              Go to Edit Page
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Dialog */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import Symptoms from CSV</DialogTitle>
            <DialogDescription>
              Upload a CSV file to import symptom records. The file should have headers: date, symptom, severity, notes, medication, dosage, time_of_day, sleep_hours, mood, weather, location, meals
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleImport}
                disabled={importing}
              />
            </div>
            {importErrors.length > 0 && (
              <Alert variant="destructive">
                <AlertDescription>
                  <ul className="list-disc list-inside">
                    {importErrors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
            {importSuccess && (
              <Alert className="bg-green-50 border-green-200">
                <AlertDescription className="text-green-800">
                  Symptoms imported successfully!
                </AlertDescription>
              </Alert>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportDialogOpen(false)} disabled={importing}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
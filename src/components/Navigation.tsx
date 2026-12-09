'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useDeviceStorage } from '@/contexts/DeviceStorageContext'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export function Navigation() {
  const pathname = usePathname()
  const { user, signOut, isDeviceMode, disableDeviceMode } = useAuth()
  const device = useDeviceStorage()
  // Leaving on-device mode: 'choose' asks keep or delete, 'confirm-delete' double-checks
  const [exitStep, setExitStep] = useState<'closed' | 'choose' | 'confirm-delete'>('closed')
  const [entryCount, setEntryCount] = useState(0)

  const navItems = [
    { href: '/', label: 'Dashboard' },
    { href: '/add', label: 'Log Symptom' },
    { href: '/history', label: 'History' },
    { href: '/insights', label: 'Insights' },
    { href: '/patterns', label: 'Patterns' },
    { href: '/doctor-prep', label: 'Doctor Visit Prep' },
  ]

  if (!user && !isDeviceMode) {
    return null
  }

  const handleSignOut = async () => {
    if (isDeviceMode) {
      // Ask first: never delete on-device entries without the user's say-so
      setEntryCount(device.getSymptoms().length)
      setExitStep('choose')
    } else {
      await signOut()
    }
  }

  const keepAndExit = () => {
    setExitStep('closed')
    disableDeviceMode()
  }

  const deleteAndExit = () => {
    setExitStep('closed')
    device.clearDeviceData()
  }

  const entriesLabel = `${entryCount} ${entryCount === 1 ? 'entry' : 'entries'}`

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <Link href="/" className="text-xl font-bold text-blue-600">
                Symptom Tracker
              </Link>
              {isDeviceMode && (
                <Badge variant="secondary" className="ml-2">On this device</Badge>
              )}
            </div>
            <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
              {navItems.map((item) => {
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${
                      isActive
                        ? 'border-blue-500 text-gray-900'
                        : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleSignOut}>
              {isDeviceMode ? 'Exit' : 'Sign Out'}
            </Button>
          </div>
        </div>
      </div>
      {/* Mobile navigation */}
      <div className="sm:hidden border-t border-gray-200">
        <div className="px-2 pt-2 pb-3 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block px-3 py-2 rounded-md text-base font-medium ${
                  isActive
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </div>
      </div>

      {/* Exiting on-device mode: keep or delete the entries saved in this browser */}
      <Dialog
        open={exitStep !== 'closed'}
        onOpenChange={(open) => { if (!open) setExitStep('closed') }}
      >
        <DialogContent>
          {exitStep === 'confirm-delete' ? (
            <>
              <DialogHeader>
                <DialogTitle>Delete {entriesLabel} permanently?</DialogTitle>
                <DialogDescription>
                  This removes every symptom entry saved in this browser. It can&apos;t be undone.
                  If you want a copy, go back and use Export CSV on the History page first.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setExitStep('choose')}>
                  Back
                </Button>
                <Button variant="destructive" onClick={deleteAndExit}>
                  Delete permanently
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Leave on-device mode</DialogTitle>
                <DialogDescription>
                  You have {entriesLabel} saved in this browser. Keep them so they&apos;re here next time,
                  or delete them from this device (for example, on a shared computer).
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setExitStep('closed')}>
                  Cancel
                </Button>
                <Button variant="outline" onClick={() => setExitStep('confirm-delete')}>
                  Delete my entries
                </Button>
                <Button onClick={keepAndExit}>
                  Keep and exit
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </nav>
  )
}

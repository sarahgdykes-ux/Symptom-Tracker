import { Alert, AlertDescription } from '@/components/ui/alert'
import { SEVERE_THRESHOLD } from '@/types/symptom'

/** True when a severity rating should show the "get help" note. */
export function isSevere(severity: number): boolean {
  return severity >= SEVERE_THRESHOLD
}

/**
 * Shown when a symptom is rated Severe or Extreme. The app can't judge how
 * serious a symptom is, so this points people to real help rather than advising.
 */
export function SevereSymptomNotice({ className = '' }: { className?: string }) {
  return (
    <Alert role="alert" className={`bg-amber-50 border-amber-300 ${className}`}>
      <AlertDescription className="text-amber-900 space-y-2">
        <p className="font-semibold">You rated this symptom as severe.</p>
        <p>
          If it&apos;s severe, getting worse, or worrying you, contact a doctor, nurse or other
          healthcare professional.
        </p>
        <p>
          If you have signs of an emergency, such as chest pain, trouble breathing, sudden weakness
          or numbness, confusion, fainting or heavy bleeding, call your local emergency number now.
        </p>
      </AlertDescription>
    </Alert>
  )
}

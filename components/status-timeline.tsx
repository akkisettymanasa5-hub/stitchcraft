import { Check } from 'lucide-react'
import { type BookingStatus, PROGRESS_FLOW, STATUS_LABEL } from '@/lib/domain'
import { cn } from '@/lib/utils'

export function StatusTimeline({ status, history }: { status: BookingStatus; history: { status: string; created_at: string }[] }) {
  if (status === 'cancelled') {
    return <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">This booking was cancelled.</p>
  }
  const current = PROGRESS_FLOW.indexOf(status)
  return (
    <ol className="flex flex-col gap-0 sm:flex-row">
      {PROGRESS_FLOW.map((step, i) => {
        const done = i <= current
        const at = history.find((h) => h.status === step)?.created_at
        return (
          <li key={step} className="relative flex flex-1 gap-3 pb-6 sm:flex-col sm:items-center sm:pb-0 sm:text-center">
            {i < PROGRESS_FLOW.length - 1 && (
              <span
                className={cn(
                  'absolute left-4 top-8 h-full w-0.5 sm:left-1/2 sm:top-4 sm:h-0.5 sm:w-full',
                  i < current ? 'bg-primary' : 'bg-border',
                )}
                aria-hidden="true"
              />
            )}
            <span
              className={cn(
                'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold',
                done ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground',
                i === current && 'ring-4 ring-brass/40',
              )}
            >
              {done ? <Check className="size-4" aria-hidden="true" /> : i + 1}
            </span>
            <div className="flex flex-col sm:mt-2">
              <span className={cn('text-sm font-semibold', !done && 'text-muted-foreground')}>{STATUS_LABEL[step]}</span>
              {at && <span className="text-xs text-muted-foreground">{new Date(at.replace(' ', 'T') + 'Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>}
            </div>
            {i === current && <span className="sr-only">(current stage)</span>}
          </li>
        )
      })}
    </ol>
  )
}

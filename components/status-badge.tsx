import { type BookingStatus, STATUS_LABEL } from '@/lib/domain'
import { cn } from '@/lib/utils'

const STYLES: Record<BookingStatus, string> = {
  pending: 'border-brass/60 bg-accent text-accent-foreground',
  confirmed: 'border-primary/30 bg-secondary text-primary',
  in_progress: 'border-brass bg-brass text-brass-foreground',
  ready: 'border-primary/40 bg-primary/10 text-primary',
  delivered: 'border-primary bg-primary text-primary-foreground',
  cancelled: 'border-destructive/30 bg-destructive/10 text-destructive',
}

const DOTS: Record<BookingStatus, string> = {
  pending: 'bg-brass',
  confirmed: 'bg-primary',
  in_progress: 'bg-brass-foreground',
  ready: 'bg-primary',
  delivered: 'bg-brass',
  cancelled: 'bg-destructive',
}

export function StatusBadge({ status, className }: { status: BookingStatus; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        STYLES[status],
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', DOTS[status], status === 'in_progress' && 'animate-pulse')} aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  )
}

export function PaymentBadge({ status }: { status: string | null }) {
  const s = status ?? 'pending'
  const style =
    s === 'paid' ? 'bg-primary/10 text-primary' : s === 'refunded' ? 'bg-muted text-muted-foreground' : 'bg-accent text-accent-foreground'
  return <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium capitalize', style)}>{s}</span>
}

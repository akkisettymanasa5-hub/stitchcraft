import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function StatCard({ label, value, icon: Icon, accent = false }: { label: string; value: string | number; icon: LucideIcon; accent?: boolean }) {
  return (
    <div className={cn('flex items-start justify-between gap-4 rounded-2xl border p-5', accent ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card')}>
      <div className="flex flex-col gap-1">
        <p className={cn('text-xs font-semibold uppercase tracking-wider', accent ? 'text-primary-foreground/70' : 'text-muted-foreground')}>{label}</p>
        <p className="font-serif text-3xl font-semibold">{value}</p>
      </div>
      <span className={cn('flex size-10 items-center justify-center rounded-full', accent ? 'bg-brass text-brass-foreground' : 'bg-accent text-primary')}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
    </div>
  )
}

import { cn } from '@/lib/utils'

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  light = false,
}: {
  eyebrow: string
  title: React.ReactNode
  description?: string
  align?: 'left' | 'center'
  light?: boolean
}) {
  return (
    <div className={cn('flex max-w-2xl flex-col gap-4', align === 'center' && 'mx-auto items-center text-center')}>
      <p className={cn('flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em]', light ? 'text-brass' : 'text-primary')}>
        <span className="h-px w-8 bg-brass" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2 className="text-4xl font-medium leading-tight text-balance md:text-5xl">{title}</h2>
      {description && (
        <p className={cn('text-base leading-relaxed text-pretty', light ? 'text-sidebar-foreground/70' : 'text-muted-foreground')}>{description}</p>
      )}
    </div>
  )
}

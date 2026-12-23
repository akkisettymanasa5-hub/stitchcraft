import Link from 'next/link'
import { Scissors } from 'lucide-react'
import { cn } from '@/lib/utils'

export function BrandLogo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" className={cn('group flex items-center gap-2', className)} aria-label="STITCHCRAFT home">
      <span
        className={cn(
          'flex size-8 items-center justify-center rounded-full transition-transform group-hover:rotate-12',
          light ? 'bg-brass text-brass-foreground' : 'bg-primary text-primary-foreground',
        )}
      >
        <Scissors className="size-4" aria-hidden="true" />
      </span>
      <span className={cn('font-serif text-xl font-semibold tracking-[0.18em]', light ? 'text-sidebar-foreground' : 'text-foreground')}>
        STITCHCRAFT
      </span>
    </Link>
  )
}

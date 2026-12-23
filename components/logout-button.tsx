'use client'

import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/client-api'
import { cn } from '@/lib/utils'

export function LogoutButton({
  variant = 'ghost',
  className,
  compact = false,
  light = false,
}: {
  variant?: 'ghost' | 'outline'
  className?: string
  compact?: boolean
  light?: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <Button
      variant={variant}
      size={compact ? 'icon' : 'sm'}
      className={cn(light && 'justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground', className)}
      disabled={pending}
      aria-label={compact ? 'Sign out' : undefined}
      onClick={() =>
        startTransition(async () => {
          await api('/api/auth/logout', { method: 'POST', body: {} })
          router.push('/')
          router.refresh()
        })
      }
    >
      <LogOut className="size-4" aria-hidden="true" />
      {!compact && 'Sign out'}
    </Button>
  )
}

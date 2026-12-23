'use client'

import { Bell } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import useSWR from 'swr'
import { api, fetcher } from '@/lib/client-api'
import type { Notification } from '@/lib/domain'
import { cn } from '@/lib/utils'

export function NotificationsBell({ light = false }: { light?: boolean }) {
  const { data, mutate } = useSWR<{ notifications: Notification[] }>('/api/notifications', fetcher, { refreshInterval: 20000 })
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const items = data?.notifications ?? []
  const unread = items.filter((n) => !n.is_read).length

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  async function toggle() {
    const next = !open
    setOpen(next)
    if (next && unread > 0) {
      await api('/api/notifications', { method: 'PATCH' }).catch(() => {})
      mutate()
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        className={cn('relative flex size-10 items-center justify-center rounded-full transition-colors', light ? 'hover:bg-sidebar-accent' : 'hover:bg-muted')}
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-brass text-[10px] font-bold text-brass-foreground">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl">
          <p className="border-b border-border px-4 py-3 text-sm font-semibold">Notifications</p>
          <ul className="max-h-96 overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">You are all caught up.</li>}
            {items.map((n) => (
              <li key={n.id} className="border-b border-border px-4 py-3 last:border-0">
                <p className="text-sm font-semibold">{n.title}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">{n.message}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(n.created_at.replace(' ', 'T') + 'Z').toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

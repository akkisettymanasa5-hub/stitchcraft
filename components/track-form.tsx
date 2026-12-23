'use client'

import { Search } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'

export function TrackForm({ initial = '' }: { initial?: string }) {
  const router = useRouter()
  const [code, setCode] = useState(initial)
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        const value = code.trim().toUpperCase()
        if (value) router.push(`/track?code=${encodeURIComponent(value)}`)
      }}
    >
      <label htmlFor="track-code" className="sr-only">
        Booking ID
      </label>
      <Input
        id="track-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="SC-XXXXXX"
        className="h-11 rounded-full px-4 font-mono uppercase tracking-wider"
        maxLength={9}
      />
      <Button type="submit" className="h-11 rounded-full px-5">
        <Search className="size-4" aria-hidden="true" />
        Track
      </Button>
    </form>
  )
}

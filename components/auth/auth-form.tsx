'use client'

import { Eye, EyeOff, Loader2, Lock, Mail, Phone, User } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api } from '@/lib/client-api'
import type { Role } from '@/lib/domain'

const HOME: Record<Role, string> = { admin: '/admin', tailor: '/tailor', customer: '/dashboard' }

const DEMO = [
  { role: 'Customer', email: 'customer@stitchcraft.com', password: 'customer123' },
  { role: 'Tailor', email: 'meera@stitchcraft.com', password: 'tailor123' },
  { role: 'Admin', email: 'admin@stitchcraft.com', password: 'admin123' },
]

function safeNext(next: string | undefined) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : null
}

export function AuthForm({ mode, next }: { mode: 'login' | 'register'; next?: string }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const form = new FormData(e.currentTarget)
    if (mode === 'register' && form.get('password') !== form.get('confirm')) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const body = Object.fromEntries(form.entries())
      const res = await api<{ role: Role }>(mode === 'login' ? '/api/auth/login' : '/api/auth/register', { body })
      const target = safeNext(next)
      router.push(target && (res.role === 'customer' || !target.startsWith('/book')) ? target : HOME[res.role])
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate={false}>
        {mode === 'register' && (
          <>
            <Field id="name" label="Full name" icon={User}>
              <Input id="name" name="name" required maxLength={80} autoComplete="name" className="h-11 pl-10" placeholder="Priya Sharma" />
            </Field>
            <Field id="phone" label="Phone (optional)" icon={Phone}>
              <Input id="phone" name="phone" type="tel" maxLength={20} autoComplete="tel" className="h-11 pl-10" placeholder="+91 98xxx xxxxx" />
            </Field>
          </>
        )}
        <Field id="email" label="Email" icon={Mail}>
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="h-11 pl-10"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field id="password" label="Password" icon={Lock}>
          <Input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={mode === 'register' ? 8 : undefined}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            className="h-11 pl-10 pr-10"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </Field>
        {mode === 'register' && (
          <>
            <Field id="confirm" label="Confirm password" icon={Lock}>
              <Input id="confirm" name="confirm" type={showPassword ? 'text' : 'password'} required autoComplete="new-password" className="h-11 pl-10" />
            </Field>
            <p className="text-xs text-muted-foreground">At least 8 characters, including a letter and a number.</p>
          </>
        )}
        {error && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={loading} className="h-11 rounded-full text-base">
          {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {mode === 'login' ? 'Sign in' : 'Create account'}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {mode === 'login' ? "New to STITCHCRAFT? " : 'Already have an account? '}
        <Link
          href={`${mode === 'login' ? '/register' : '/login'}${next ? `?next=${encodeURIComponent(next)}` : ''}`}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {mode === 'login' ? 'Create an account' : 'Sign in'}
        </Link>
      </p>

      {mode === 'login' && (
        <div className="rounded-2xl border border-dashed border-border bg-secondary/50 p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Demo accounts</p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO.map((d) => (
              <button
                key={d.role}
                type="button"
                onClick={() => {
                  setEmail(d.email)
                  setPassword(d.password)
                }}
                className="rounded-xl border border-border bg-card px-2 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
              >
                {d.role}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Click a role to fill in its credentials, then sign in.</p>
        </div>
      )}
    </div>
  )
}

function Field({ id, label, icon: Icon, children }: { id: string; label: string; icon: typeof Mail; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        {children}
      </div>
    </div>
  )
}

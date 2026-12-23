import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/auth-form'
import { AuthShell } from '@/components/auth/auth-shell'
import { getCurrentUser, homeFor } from '@/lib/auth'

export const metadata: Metadata = { title: 'Sign in | STITCHCRAFT' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getCurrentUser()
  if (user) redirect(homeFor(user.role))
  const { next } = await searchParams
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to manage bookings, measurements and orders.">
      <AuthForm mode="login" next={next} />
    </AuthShell>
  )
}

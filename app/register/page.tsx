import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/auth-form'
import { AuthShell } from '@/components/auth/auth-shell'
import { getCurrentUser, homeFor } from '@/lib/auth'

export const metadata: Metadata = { title: 'Create account | STITCHCRAFT' }

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getCurrentUser()
  if (user) redirect(homeFor(user.role))
  const { next } = await searchParams
  return (
    <AuthShell title="Create your account" subtitle="Save your measurements once and book in seconds.">
      <AuthForm mode="register" next={next} />
    </AuthShell>
  )
}

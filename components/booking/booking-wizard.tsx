'use client'

import { ArrowLeft, ArrowRight, Check, Clock, CreditCard, Home, Loader2, Ruler, Scissors, Store, Zap } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { toast } from 'sonner'
import { CardFields, EMPTY_CARD } from '@/components/card-fields'
import { Button, buttonVariants } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { api, fetcher } from '@/lib/client-api'
import {
  addDays,
  computePrice,
  estimatedDeliveryDays,
  formatDate,
  formatINR,
  formatSlot,
  type Measurement,
  type Service,
  type Tailor,
  TIME_SLOTS,
  toISODate,
} from '@/lib/domain'
import { cn } from '@/lib/utils'

const STEPS = ['Service', 'Tailor & Slot', 'Details', 'Payment']

function upcomingDays(count: number) {
  const today = toISODate(new Date())
  const days: string[] = []
  for (let i = 0; days.length < count; i++) {
    const iso = addDays(today, i)
    const [y, m, d] = iso.split('-').map(Number)
    if (new Date(y, m - 1, d).getDay() !== 0) days.push(iso)
  }
  return days
}

function slotPassed(date: string, slot: string) {
  if (date !== toISODate(new Date())) return false
  return Number(slot.split(':')[0]) <= new Date().getHours()
}

export function BookingWizard({
  services,
  tailors,
  measurements,
  initialServiceId,
  initialTailorId,
}: {
  services: Service[]
  tailors: Tailor[]
  measurements: Measurement[]
  initialServiceId: number | null
  initialTailorId: number | null
}) {
  const days = useMemo(() => upcomingDays(14), [])
  const [step, setStep] = useState(initialServiceId && services.some((s) => s.id === initialServiceId) ? 1 : 0)
  const [serviceId, setServiceId] = useState<number | null>(services.some((s) => s.id === initialServiceId) ? initialServiceId : null)
  const [tailorId, setTailorId] = useState<number | null>(initialTailorId)
  const [date, setDate] = useState(days[0])
  const [slot, setSlot] = useState<string | null>(null)
  const [measurementId, setMeasurementId] = useState<number | null>(measurements[0]?.id ?? null)
  const [serviceMode, setServiceMode] = useState<'studio' | 'home_visit'>('studio')
  const [fabricSource, setFabricSource] = useState<'own' | 'studio'>('own')
  const [express, setExpress] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [notes, setNotes] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'pay_at_studio'>('card')
  const [card, setCard] = useState(EMPTY_CARD)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{ bookingCode: string; total: number; paymentStatus: string } | null>(null)

  const service = services.find((s) => s.id === serviceId) ?? null
  const eligibleTailors = service ? tailors.filter((t) => t.service_ids.includes(service.id)) : []
  const tailor = eligibleTailors.find((t) => t.id === tailorId) ?? null

  const { data: availability, isLoading: loadingSlots, mutate: refreshSlots } = useSWR<{ taken: string[] }>(
    tailor ? `/api/availability?tailorId=${tailor.id}&date=${date}` : null,
    fetcher,
  )
  const taken = new Set(availability?.taken ?? [])

  const price = service
    ? computePrice({ basePrice: service.base_price, quantity, express, homeVisit: serviceMode === 'home_visit', studioFabric: fabricSource === 'studio' })
    : null
  const delivery = service ? addDays(date, estimatedDeliveryDays(service.delivery_days, express)) : null

  const canNext = [!!service, !!tailor && !!slot, true, true][step]

  async function submit() {
    if (!service || !tailor || !slot) return
    setSubmitting(true)
    try {
      const res = await api<{ bookingCode: string; total: number; paymentStatus: string }>('/api/bookings', {
        body: {
          serviceId: service.id,
          tailorId: tailor.id,
          date,
          slot,
          measurementId,
          serviceMode,
          fabricSource,
          express,
          quantity,
          notes,
          paymentMethod,
          card: paymentMethod === 'card' ? card : undefined,
        },
      })
      setResult(res)
      toast.success(`Booking ${res.bookingCode} confirmed`)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Booking failed.'
      toast.error(message)
      if (/slot/i.test(message)) {
        setSlot(null)
        setStep(1)
        refreshSlots()
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (result && service && tailor && slot) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center gap-6 rounded-3xl border border-border bg-card p-8 text-center md:p-12" aria-live="polite">
        <span className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-8" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-medium">Booking confirmed</h1>
          <p className="text-muted-foreground">We have reserved your slot and notified {tailor.name}.</p>
        </div>
        <div className="w-full rounded-2xl border border-dashed border-primary/40 bg-accent/50 p-5">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Your booking ID</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-widest text-primary">{result.bookingCode}</p>
        </div>
        <dl className="grid w-full grid-cols-2 gap-4 text-left text-sm">
          <Info label="Service" value={service.name} />
          <Info label="Appointment" value={`${formatDate(date)}, ${formatSlot(slot)}`} />
          <Info label="Total" value={formatINR(result.total)} />
          <Info label="Payment" value={result.paymentStatus === 'paid' ? 'Paid' : 'Pay at studio'} />
        </dl>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/dashboard" className={cn(buttonVariants(), 'rounded-full px-6')}>
            Go to dashboard
          </Link>
          <Link href={`/track?code=${result.bookingCode}`} className={cn(buttonVariants({ variant: 'outline' }), 'rounded-full px-6')}>
            Track order
          </Link>
        </div>
      </section>
    )
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="flex flex-col gap-8 lg:col-span-2">
        <div className="flex flex-col gap-3">
          <h1 className="text-4xl font-medium md:text-5xl">Book an appointment</h1>
          <ol className="flex gap-2" aria-label="Booking progress">
            {STEPS.map((label, i) => (
              <li key={label} className="flex flex-1 flex-col gap-2">
                <span className={cn('h-1.5 rounded-full', i <= step ? 'bg-primary' : 'bg-border')} aria-hidden="true" />
                <span className={cn('text-xs font-semibold', i === step ? 'text-primary' : 'text-muted-foreground')} aria-current={i === step ? 'step' : undefined}>
                  <span className="hidden sm:inline">{i + 1}. </span>
                  {label}
                </span>
              </li>
            ))}
          </ol>
        </div>

        {step === 0 && (
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="sr-only">Choose a service</legend>
            {services.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setServiceId(s.id)
                  if (!tailors.find((t) => t.id === tailorId)?.service_ids.includes(s.id)) setTailorId(null)
                }}
                aria-pressed={serviceId === s.id}
                className={cn(
                  'flex gap-4 rounded-2xl border-2 bg-card p-3 text-left transition-all hover:border-primary/50',
                  serviceId === s.id ? 'border-primary shadow-lg shadow-primary/10' : 'border-transparent',
                )}
              >
                <span className="relative size-20 shrink-0 overflow-hidden rounded-xl">
                  <Image src={s.image} alt="" fill sizes="80px" className="object-cover" />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-sm text-muted-foreground">From {formatINR(s.base_price)}</span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="size-3" aria-hidden="true" /> {s.delivery_days} days
                  </span>
                </span>
              </button>
            ))}
          </fieldset>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-8">
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-lg font-semibold">Choose your tailor</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {eligibleTailors.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={tailorId === t.id}
                    onClick={() => {
                      setTailorId(t.id)
                      setSlot(null)
                    }}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border-2 bg-card p-3 text-left transition-all hover:border-primary/50',
                      tailorId === t.id ? 'border-primary' : 'border-transparent',
                    )}
                  >
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-full">
                      <Image src={t.image} alt="" fill sizes="48px" className="object-cover" />
                    </span>
                    <span className="flex flex-col">
                      <span className="text-sm font-semibold">{t.name}</span>
                      <span className="text-xs text-muted-foreground">{t.experience_years} yrs · {t.rating?.toFixed(1) ?? 'New'} rating</span>
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-lg font-semibold">Pick a date</legend>
              <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
                {days.map((d) => {
                  const dt = new Date(`${d}T00:00:00`)
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={date === d}
                      aria-label={formatDate(d)}
                      onClick={() => {
                        setDate(d)
                        setSlot(null)
                      }}
                      className={cn(
                        'flex w-16 shrink-0 flex-col items-center gap-0.5 rounded-2xl border py-3 transition-colors',
                        date === d ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary/50',
                      )}
                    >
                      <span className="text-xs uppercase">{dt.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
                      <span className="font-serif text-2xl font-semibold">{dt.getDate()}</span>
                      <span className="text-xs">{dt.toLocaleDateString('en-IN', { month: 'short' })}</span>
                    </button>
                  )
                })}
              </div>
            </fieldset>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 flex items-center gap-2 text-lg font-semibold">
                Available time slots
                {loadingSlots && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Loading slots" />}
              </legend>
              {!tailor ? (
                <p className="text-sm text-muted-foreground">Select a tailor to see live availability.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {TIME_SLOTS.map((s) => {
                    const unavailable = taken.has(s) || slotPassed(date, s)
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={unavailable || loadingSlots}
                        aria-pressed={slot === s}
                        onClick={() => setSlot(s)}
                        className={cn(
                          'rounded-xl border py-3 text-sm font-semibold transition-colors',
                          slot === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary/50',
                          unavailable && 'cursor-not-allowed border-dashed bg-muted text-muted-foreground line-through hover:border-border',
                        )}
                      >
                        {formatSlot(s)}
                        {taken.has(s) && <span className="sr-only"> (booked)</span>}
                      </button>
                    )
                  })}
                </div>
              )}
            </fieldset>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-8">
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 flex w-full items-center justify-between text-lg font-semibold">
                Measurement profile
                <Link href="/dashboard/measurements" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
                  Manage
                </Link>
              </legend>
              {measurements.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                  No saved measurements yet. Your tailor will measure you at the appointment, or{' '}
                  <Link href="/dashboard/measurements" className="font-semibold text-primary underline">
                    add a profile now
                  </Link>
                  .
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {[...measurements, null].map((m) => (
                    <button
                      key={m?.id ?? 'none'}
                      type="button"
                      aria-pressed={measurementId === (m?.id ?? null)}
                      onClick={() => setMeasurementId(m?.id ?? null)}
                      className={cn(
                        'flex items-center gap-3 rounded-xl border-2 bg-card p-3 text-left',
                        measurementId === (m?.id ?? null) ? 'border-primary' : 'border-transparent',
                      )}
                    >
                      <Ruler className="size-5 text-primary" aria-hidden="true" />
                      <span className="flex flex-col">
                        <span className="text-sm font-semibold">{m ? m.profile_name : 'Measure me at the studio'}</span>
                        {m && <span className="text-xs text-muted-foreground">Chest {m.chest ?? '-'} · Waist {m.waist ?? '-'} in</span>}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </fieldset>

            <div className="grid gap-6 sm:grid-cols-2">
              <Choice
                legend="Fitting location"
                value={serviceMode}
                onChange={setServiceMode}
                options={[
                  { value: 'studio', label: 'At the studio', hint: 'Free', icon: Store },
                  { value: 'home_visit', label: 'Home visit', hint: `+${formatINR(299)}`, icon: Home },
                ]}
              />
              <Choice
                legend="Fabric"
                value={fabricSource}
                onChange={setFabricSource}
                options={[
                  { value: 'own', label: 'I bring my fabric', hint: 'Included', icon: Scissors },
                  { value: 'studio', label: 'Studio fabric', hint: '+35%', icon: Scissors },
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
                <input type="checkbox" checked={express} onChange={(e) => setExpress(e.target.checked)} className="size-4 accent-primary" />
                <Zap className="size-4 text-brass" aria-hidden="true" />
                <span className="text-sm font-semibold">Express delivery</span>
                <span className="text-xs text-muted-foreground">Half the time, +40%</span>
              </label>
              <div className="flex items-center gap-3">
                <span id="qty-label" className="text-sm font-semibold">Quantity</span>
                <div className="flex items-center rounded-full border border-border bg-card" role="group" aria-labelledby="qty-label">
                  <button type="button" className="px-4 py-2 text-lg" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">
                    -
                  </button>
                  <span className="w-6 text-center font-semibold" aria-live="polite">{quantity}</span>
                  <button type="button" className="px-4 py-2 text-lg" onClick={() => setQuantity((q) => Math.min(10, q + 1))} aria-label="Increase quantity">
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="notes">Style notes for your tailor</Label>
              <Textarea
                id="notes"
                value={notes}
                maxLength={500}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Peak lapels, slim fit trousers, contrast lining..."
                className="min-h-24 bg-card"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-6">
            <Choice
              legend="Payment method"
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={[
                { value: 'card', label: 'Pay now by card', hint: 'Instant confirmation', icon: CreditCard },
                { value: 'pay_at_studio', label: 'Pay at studio', hint: 'Cash or UPI on delivery', icon: Store },
              ]}
            />
            {paymentMethod === 'card' && <CardFields value={card} onChange={setCard} />}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-border pt-6">
          <Button variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0} className="rounded-full">
            <ArrowLeft className="size-4" aria-hidden="true" /> Back
          </Button>
          {step < 3 ? (
            <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext} className="rounded-full px-6">
              Continue <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button onClick={submit} disabled={submitting} className="rounded-full px-6">
              {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {paymentMethod === 'card' ? `Pay ${price ? formatINR(price.total) : ''}` : 'Confirm booking'}
            </Button>
          )}
        </div>
      </div>

      <aside className="h-fit rounded-3xl bg-sidebar p-6 text-sidebar-foreground lg:sticky lg:top-24" aria-label="Booking summary">
        <h2 className="text-2xl font-medium">Summary</h2>
        <div className="tape-measure my-4 h-1.5 rounded-full" aria-hidden="true" />
        <dl className="flex flex-col gap-3 text-sm">
          <Row label="Service" value={service?.name ?? 'Not selected'} />
          <Row label="Tailor" value={tailor?.name ?? 'Not selected'} />
          <Row label="Date" value={formatDate(date)} />
          <Row label="Time" value={slot ? formatSlot(slot) : 'Not selected'} />
          {delivery && <Row label="Est. delivery" value={formatDate(delivery)} />}
        </dl>
        {price && (
          <dl className="mt-5 flex flex-col gap-2 border-t border-sidebar-border pt-5 text-sm">
            <Row label={`Garment x${quantity}`} value={formatINR(price.garments)} />
            {price.expressFee > 0 && <Row label="Express" value={formatINR(price.expressFee)} />}
            {price.fabricFee > 0 && <Row label="Studio fabric" value={formatINR(price.fabricFee)} />}
            {price.visitFee > 0 && <Row label="Home visit" value={formatINR(price.visitFee)} />}
            <div className="mt-2 flex items-baseline justify-between border-t border-sidebar-border pt-3">
              <dt className="font-semibold">Total</dt>
              <dd className="font-serif text-3xl font-semibold text-brass">{formatINR(price.total)}</dd>
            </div>
          </dl>
        )}
      </aside>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-sidebar-foreground/60">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  )
}

function Choice<T extends string>({
  legend,
  value,
  onChange,
  options,
}: {
  legend: string
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; hint: string; icon: typeof Store }[]
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-lg font-semibold">{legend}</legend>
      {options.map((o) => (
        <label
          key={o.value}
          className={cn(
            'flex cursor-pointer items-center gap-3 rounded-xl border-2 bg-card px-4 py-3 transition-colors',
            value === o.value ? 'border-primary' : 'border-transparent hover:border-primary/30',
          )}
        >
          <input type="radio" name={legend} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
          <o.icon className="size-5 text-primary" aria-hidden="true" />
          <span className="flex-1 text-sm font-semibold">{o.label}</span>
          <span className="text-xs text-muted-foreground">{o.hint}</span>
        </label>
      ))}
    </fieldset>
  )
}

'use client'

import { Input } from './ui/input'
import { Label } from './ui/label'

export type CardDetails = { name: string; number: string; expiry: string; cvc: string }
export const EMPTY_CARD: CardDetails = { name: '', number: '', expiry: '', cvc: '' }

export function CardFields({ value, onChange }: { value: CardDetails; onChange: (v: CardDetails) => void }) {
  const set = (patch: Partial<CardDetails>) => onChange({ ...value, ...patch })
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-secondary/40 p-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="card-name">Name on card</Label>
        <Input id="card-name" autoComplete="cc-name" value={value.name} onChange={(e) => set({ name: e.target.value })} className="bg-card" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="card-number">Card number</Label>
        <Input
          id="card-number"
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="4242 4242 4242 4242"
          className="bg-card font-mono tracking-wider"
          value={value.number}
          onChange={(e) =>
            set({
              number: e.target.value
                .replace(/\D/g, '')
                .slice(0, 16)
                .replace(/(\d{4})(?=\d)/g, '$1 '),
            })
          }
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="card-exp">Expiry</Label>
          <Input
            id="card-exp"
            autoComplete="cc-exp"
            placeholder="MM/YY"
            className="bg-card font-mono"
            value={value.expiry}
            onChange={(e) => {
              const d = e.target.value.replace(/\D/g, '').slice(0, 4)
              set({ expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d })
            }}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="card-cvc">CVC</Label>
          <Input
            id="card-cvc"
            inputMode="numeric"
            autoComplete="cc-csc"
            className="bg-card font-mono"
            value={value.cvc}
            onChange={(e) => set({ cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })}
          />
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Demo payment. Use 4242 4242 4242 4242 with any future expiry. 4000 0000 0000 0002 simulates a decline. No real charge is made.
      </p>
    </div>
  )
}

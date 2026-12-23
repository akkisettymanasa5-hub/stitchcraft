import Image from 'next/image'
import { BrandLogo } from '@/components/brand-logo'

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-sidebar lg:block">
        <Image src="/images/atelier.png" alt="" fill priority sizes="50vw" className="object-cover opacity-70" />
        <div className="absolute inset-0 flex flex-col justify-end gap-4 bg-gradient-to-t from-sidebar via-sidebar/40 to-transparent p-12 text-sidebar-foreground">
          <div className="tape-measure h-2 w-40 rounded-full" aria-hidden="true" />
          <p className="max-w-md font-serif text-4xl leading-tight text-balance">
            {'"The fit is the thing. Everything else is decoration."'}
          </p>
          <p className="text-sm text-sidebar-foreground/70">Meera Iyer, Head of Couture</p>
        </div>
      </div>
      <div className="flex flex-col px-4 py-8 md:px-12">
        <BrandLogo />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 py-12">
          <div className="flex flex-col gap-2">
            <h1 className="text-4xl font-medium">{title}</h1>
            <p className="text-muted-foreground">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </main>
  )
}

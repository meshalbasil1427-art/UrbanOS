import { useEffect, useState, type ReactNode } from 'react'

import { fetchModelContext } from '../../lib/api'
import {
  MODEL_REFERENCE_CONTEXT_NOTE_AR,
  modelReferenceDateLabelAr,
} from '../../lib/displayLabels'
import type { ProductStep } from '../../lib/productSteps'
import { ProductNavigation } from './ProductNavigation'

interface ProductShellProps {
  step: ProductStep
  apiConnected: boolean
  onNavigate: (step: ProductStep) => void
  children: ReactNode
}

function StatusBadge({
  label,
  tone,
}: {
  label: string
  tone: 'prototype' | 'region' | 'online' | 'offline'
}) {
  const styles = {
    prototype: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
    region: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
    online: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    offline: 'border-red-500/35 bg-red-500/10 text-red-300',
  }[tone]

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles}`}
    >
      {tone === 'online' ? (
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
      ) : null}
      {tone === 'offline' ? (
        <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
      ) : null}
      {label}
    </span>
  )
}

export function ProductShell({
  step,
  apiConnected,
  onNavigate,
  children,
}: ProductShellProps) {
  const [referenceDate, setReferenceDate] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void fetchModelContext()
      .then((context) => {
        if (!cancelled) setReferenceDate(context.reference_date)
      })
      .catch(() => {
        if (!cancelled) setReferenceDate(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="flex min-h-screen flex-col">
      <header className="shrink-0 border-b border-slate-800/90 bg-[#070d18] px-4 py-4 md:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-300">
            UrbanOS
          </span>
          <StatusBadge label="نموذج أولي" tone="prototype" />
          <StatusBadge label="الرياض" tone="region" />
          <StatusBadge
            label={apiConnected ? 'الاتصال بالـ API: متصل' : 'الاتصال بالـ API: غير متصل'}
            tone={apiConnected ? 'online' : 'offline'}
          />
        </div>

        {referenceDate ? (
          <div className="mt-3 max-w-3xl rounded-lg border border-slate-800/80 bg-slate-950/40 px-3 py-2">
            <p className="text-xs font-medium text-slate-300">
              {modelReferenceDateLabelAr(referenceDate)}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              {MODEL_REFERENCE_CONTEXT_NOTE_AR}
            </p>
          </div>
        ) : null}

        <div className="mt-4">
          <ProductNavigation step={step} onNavigate={onNavigate} />
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  )
}

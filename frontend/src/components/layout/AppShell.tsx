import type { ReactNode } from 'react'

import type { AppStep } from '../../lib/appSteps'
import { AppNavigation } from './AppNavigation'

interface AppShellProps {
  step: AppStep
  apiConnected: boolean
  onNavigate: (step: AppStep) => void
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

export function AppShell({ step, apiConnected, onNavigate, children }: AppShellProps) {
  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="shrink-0 border-b border-slate-800/90 bg-[#070d18] px-4 py-4 md:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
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
        </div>
        <div className="mt-4">
          <AppNavigation step={step} onNavigate={onNavigate} />
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  )
}

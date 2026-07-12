interface DashboardHeaderProps {
  disclaimer: string
  apiConnected: boolean
}

function StatusBadge({
  label,
  tone,
}: {
  label: string
  tone: 'prototype' | 'region' | 'online' | 'offline'
}) {
  const styles = {
    prototype:
      'border-amber-500/35 bg-amber-500/10 text-amber-300',
    region: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
    online: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    offline: 'border-red-500/35 bg-red-500/10 text-red-300',
  }[tone]

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${styles}`}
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

export function DashboardHeader({ disclaimer, apiConnected }: DashboardHeaderProps) {
  return (
    <header className="dashboard-header border-b border-slate-800/90 bg-[#070d18] px-6 py-5">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.2em] text-sky-300">
              UrbanOS
            </span>
            <div className="flex flex-wrap gap-2">
              <StatusBadge label="Prototype" tone="prototype" />
              <StatusBadge label="Riyadh" tone="region" />
              <StatusBadge
                label={apiConnected ? 'API Connected' : 'Backend Offline'}
                tone={apiConnected ? 'online' : 'offline'}
              />
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-50 md:text-[1.65rem]">
              Riyadh Infrastructure Impact Map
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-slate-400">
              Decision intelligence for infrastructure disruption and coordination
            </p>
          </div>
        </div>

        <div className="max-w-xs rounded-xl border border-slate-800/80 bg-slate-900/50 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Data notice
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{disclaimer}</p>
        </div>
      </div>
    </header>
  )
}

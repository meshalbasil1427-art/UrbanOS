import { PROTOTYPE_DISCLAIMER_AR } from '../../lib/displayLabels'

interface DashboardHeaderProps {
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
    prototype: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
    region: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
    online: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
    offline: 'border-red-500/35 bg-red-500/10 text-red-300',
  }[tone]

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${styles}`}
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

export function DashboardHeader({ apiConnected }: DashboardHeaderProps) {
  return (
    <header className="dashboard-header border-b border-slate-800/90 bg-[#070d18] px-6 py-5">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-sky-500/15 px-2.5 py-1 text-xs font-bold tracking-wide text-sky-300">
              UrbanOS
            </span>
            <div className="flex flex-wrap gap-2">
              <StatusBadge label="نموذج أولي" tone="prototype" />
              <StatusBadge label="الرياض" tone="region" />
              <StatusBadge
                label={apiConnected ? 'الاتصال بالـ API: متصل' : 'الاتصال بالـ API: غير متصل'}
                tone={apiConnected ? 'online' : 'offline'}
              />
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-sky-400/90">لوحة القرار البلدي — UrbanOS</p>
            <h1 className="mt-1 text-2xl font-bold leading-snug text-slate-50 md:text-[1.75rem]">
              لوحة تأثير مشاريع البنية التحتية على الحركة المرورية
            </h1>
            <p className="mt-2 max-w-3xl text-base leading-relaxed text-slate-400">
              محرك قرار بلدي لتحليل أثر المشاريع، موثوقية الطرق، وأولويات المراجعة
            </p>
          </div>
        </div>

        <div className="max-w-sm rounded-xl border border-slate-800/80 bg-slate-900/50 px-4 py-3">
          <p className="text-xs font-semibold text-slate-500">تنويه البيانات</p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
            {PROTOTYPE_DISCLAIMER_AR}
          </p>
        </div>
      </div>
    </header>
  )
}

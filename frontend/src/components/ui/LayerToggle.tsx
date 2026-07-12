export interface LayerVisibility {
  projects: boolean
  facilities: boolean
  districts: boolean
}

interface LayerToggleProps {
  visibility: LayerVisibility
  counts: Record<string, number>
  onChange: (next: LayerVisibility) => void
}

const LAYER_OPTIONS: {
  key: keyof LayerVisibility
  label: string
  countKey: string
}[] = [
  { key: 'projects', label: 'المشاريع', countKey: 'projects' },
  { key: 'facilities', label: 'المرافق', countKey: 'facilities' },
  { key: 'districts', label: 'الأحياء (مرجعي)', countKey: 'districts' },
]

export function LayerToggle({ visibility, counts, onChange }: LayerToggleProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {LAYER_OPTIONS.map(({ key, label, countKey }) => {
        const active = visibility[key]
        const count = counts[countKey] ?? 0

        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange({ ...visibility, [key]: !active })}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-all ${
              active
                ? 'border-sky-500/50 bg-sky-600/20 text-sky-100'
                : 'border-slate-700 bg-slate-900/80 text-slate-500 hover:border-slate-600 hover:text-slate-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${active ? 'bg-sky-400' : 'bg-slate-600'}`}
            />
            <span>{label}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${
                active ? 'bg-sky-500/20 text-sky-200' : 'bg-slate-800 text-slate-500'
              }`}
            >
              {count}
            </span>
          </button>
        )
      })}
    </div>
  )
}

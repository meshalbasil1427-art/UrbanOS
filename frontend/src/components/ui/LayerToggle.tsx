export interface LayerVisibility {
  roads: boolean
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
  { key: 'roads', label: 'الطرق', countKey: 'roads' },
  { key: 'projects', label: 'المشاريع', countKey: 'projects' },
  { key: 'facilities', label: 'المرافق', countKey: 'facilities' },
  { key: 'districts', label: 'الأحياء', countKey: 'districts' },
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
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
              active
                ? 'border-[rgba(50,139,255,0.55)] bg-[var(--brand-soft)] text-[var(--urban-text)]'
                : 'border-[var(--border-default)] bg-[var(--surface-secondary)] text-[var(--urban-text-muted)] hover:border-[var(--border-default)]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${active ? 'bg-[var(--urban-cyan)]' : 'bg-[rgba(144,167,199,0.45)]'}`}
            />
            <span>{label}</span>
            <span className="tabular-nums text-xs opacity-80">
              {count}
              {!active ? ' — مخفاة' : ''}
            </span>
          </button>
        )
      })}
    </div>
  )
}

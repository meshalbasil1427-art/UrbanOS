import {
  agencyLabelAr,
  projectStatusLabelAr,
  projectTypeLabelAr,
  uiiBandLabelAr,
} from '../../lib/displayLabels'
import { UII_BAND_ORDER } from '../../lib/mapStyles'

export interface ProjectFiltersState {
  status: string | null
  projectType: string | null
  agency: string | null
  uiiBand: string | null
}

interface ProjectFiltersProps {
  filters: ProjectFiltersState
  options: {
    statuses: string[]
    projectTypes: string[]
    agencies: string[]
  }
  onChange: (next: ProjectFiltersState) => void
  onReset: () => void
  activeCount: number
}

const EMPTY: ProjectFiltersState = {
  status: null,
  projectType: null,
  agency: null,
  uiiBand: null,
}

export function emptyProjectFilters(): ProjectFiltersState {
  return { ...EMPTY }
}

function SelectField({
  label,
  value,
  options,
  formatOption,
  onChange,
}: {
  label: string
  value: string | null
  options: string[]
  formatOption: (value: string) => string
  onChange: (value: string | null) => void
}) {
  return (
    <label className="block min-w-[8rem] flex-1 text-xs text-[var(--urban-text-muted)]">
      <span className="mb-1 block">{label}</span>
      <select
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || null)}
        className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface-secondary)] px-2 py-1.5 text-sm text-[var(--urban-text)]"
      >
        <option value="">الكل</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {formatOption(option)}
          </option>
        ))}
      </select>
    </label>
  )
}

export function ProjectFilters({
  filters,
  options,
  onChange,
  onReset,
  activeCount,
}: ProjectFiltersProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        {activeCount > 0 ? (
          <button
            type="button"
            onClick={onReset}
            className="text-[11px] text-[var(--urban-cyan)] hover:text-[var(--urban-text)]"
          >
            إعادة التصفية ({activeCount})
          </button>
        ) : (
          <span />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <SelectField
          label="الحالة"
          value={filters.status}
          options={options.statuses}
          formatOption={(value) => projectStatusLabelAr(value)}
          onChange={(status) => onChange({ ...filters, status })}
        />
        <SelectField
          label="النوع"
          value={filters.projectType}
          options={options.projectTypes}
          formatOption={projectTypeLabelAr}
          onChange={(projectType) => onChange({ ...filters, projectType })}
        />
        <SelectField
          label="الجهة"
          value={filters.agency}
          options={options.agencies}
          formatOption={(value) => agencyLabelAr(value, null)}
          onChange={(agency) => onChange({ ...filters, agency })}
        />
        <SelectField
          label="مستوى أثر المشروع"
          value={filters.uiiBand}
          options={[...UII_BAND_ORDER]}
          formatOption={uiiBandLabelAr}
          onChange={(uiiBand) => onChange({ ...filters, uiiBand })}
        />
      </div>
    </div>
  )
}

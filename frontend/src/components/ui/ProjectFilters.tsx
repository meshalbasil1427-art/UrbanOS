import {
  agencyLabelAr,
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
    <label className="block min-w-[8rem] flex-1 text-xs text-slate-400">
      <span className="mb-1 block">{label}</span>
      <select
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || null)}
        className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm text-slate-100"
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
        <p className="text-xs font-semibold text-slate-300">تصفية المشاريع</p>
        {activeCount > 0 ? (
          <button
            type="button"
            onClick={onReset}
            className="text-[11px] text-sky-300 hover:text-sky-200"
          >
            إعادة التصفية ({activeCount})
          </button>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <SelectField
          label="الحالة"
          value={filters.status}
          options={options.statuses}
          formatOption={(value) => value}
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
          label="نطاق UII"
          value={filters.uiiBand}
          options={[...UII_BAND_ORDER]}
          formatOption={uiiBandLabelAr}
          onChange={(uiiBand) => onChange({ ...filters, uiiBand })}
        />
      </div>
    </div>
  )
}

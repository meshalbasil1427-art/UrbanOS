import {
  GOOGLE_MAPS_CONFIG_MISSING_BODY_AR,
  GOOGLE_MAPS_CONFIG_MISSING_TITLE_AR,
} from '../../lib/displayLabels'

/** Professional Arabic empty state when Google Maps env values are missing. */
export function MapConfigMissing() {
  return (
    <div
      className="flex h-full min-h-[320px] w-full items-center justify-center bg-[#0b1220] px-6 py-10"
      role="status"
      aria-live="polite"
    >
      <div className="max-w-md text-center">
        <p className="text-lg font-semibold text-slate-100">
          {GOOGLE_MAPS_CONFIG_MISSING_TITLE_AR}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          {GOOGLE_MAPS_CONFIG_MISSING_BODY_AR}
        </p>
      </div>
    </div>
  )
}

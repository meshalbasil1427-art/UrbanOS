import {
  GOOGLE_MAPS_CONFIG_MISSING_BODY_AR,
  GOOGLE_MAPS_CONFIG_MISSING_TITLE_AR,
} from '../../lib/displayLabels'
import { EmptyState } from '../ui/EmptyState'
import { MapIcon } from '../layout/NavIcons'

/** Professional Arabic empty state when Google Maps env values are missing. */
export function MapConfigMissing() {
  return (
    <div
      className="flex h-full min-h-[320px] w-full items-center justify-center px-6 py-10"
      style={{ background: 'var(--rased-bg-canvas)' }}
      role="status"
      aria-live="polite"
    >
      <EmptyState
        icon={<MapIcon width={28} height={28} />}
        title={GOOGLE_MAPS_CONFIG_MISSING_TITLE_AR}
        description={GOOGLE_MAPS_CONFIG_MISSING_BODY_AR}
        className="max-w-md text-center"
      />
    </div>
  )
}

import { Skeleton } from '../ui/Skeleton'

/**
 * Structural loading placeholder for the map workspace — mirrors the actual
 * `command-workspace` layout (control rail, KPI strip, map canvas, legend)
 * instead of a centered spinner, so the shell doesn't jump when real data
 * and the map canvas replace it.
 */
export function MapWorkspaceSkeleton() {
  return (
    <div className="command-workspace" aria-hidden="true">
      <div className="map-skeleton-rail">
        <Skeleton variant="circle" width={28} height={28} />
        <Skeleton height={10} width="70%" />
        <Skeleton height={10} width="55%" />
      </div>

      <div className="kpi-strip">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="kpi-card">
            <Skeleton variant="text" width="60%" />
            <Skeleton height={20} width="40%" className="mt-2" />
          </div>
        ))}
      </div>

      <section className="command-map-stage map-skeleton-stage">
        <Skeleton className="map-skeleton-canvas" />
        <div className="map-legend map-skeleton-legend">
          <Skeleton variant="text" width="70%" />
          <Skeleton variant="text" width="85%" />
          <Skeleton variant="text" width="60%" />
        </div>
      </section>
    </div>
  )
}

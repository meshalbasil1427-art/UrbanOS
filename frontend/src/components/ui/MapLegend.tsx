import {
  DISTRICT_COLOR,
  FACILITY_COLOR,
  UII_BAND_COLORS,
  UII_BAND_ORDER,
  URI_BAND_COLORS,
  URI_BAND_ORDER,
} from '../../lib/mapStyles'

function BandLine({ color }: { color: string }) {
  return (
    <span
      className="inline-block h-1.5 w-6 rounded-full"
      style={{ backgroundColor: color }}
    />
  )
}

function SymbolDot({ color, ring }: { color: string; ring?: string }) {
  return (
    <span
      className="inline-block h-3 w-3 rounded-full ring-2"
      style={{ backgroundColor: color, boxShadow: `0 0 0 1px ${ring ?? 'rgba(255,255,255,0.15)'}` }}
    />
  )
}

function RoadCorridorSymbol() {
  return (
    <span className="inline-flex h-3 w-6 items-center">
      <span className="h-1 w-full rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-500" />
    </span>
  )
}

export function MapLegend() {
  return (
    <div className="map-legend w-full rounded-xl border border-slate-800/90 bg-[#0a1220]/95 p-4 shadow-xl backdrop-blur-sm xl:max-w-none">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        Operational legend
      </p>

      <div className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <p className="text-xs font-medium text-slate-200">Road Reliability / URI</p>
          <ul className="mt-2 space-y-1.5">
            {URI_BAND_ORDER.map((band) => (
              <li key={band} className="flex items-center gap-2.5 text-[11px] text-slate-400">
                <BandLine color={URI_BAND_COLORS[band]} />
                <span>{band}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-200">Project Impact / UII</p>
          <ul className="mt-2 space-y-1.5">
            {UII_BAND_ORDER.map((band) => (
              <li key={band} className="flex items-center gap-2.5 text-[11px] text-slate-400">
                <SymbolDot color={UII_BAND_COLORS[band]} />
                <span>{band}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-2 xl:col-span-2">
          <p className="text-xs font-medium text-slate-200">Map symbols</p>
          <ul className="mt-2 space-y-2">
            <li className="flex items-center gap-2.5 text-[11px] text-slate-400">
              <RoadCorridorSymbol />
              <span>Road corridor</span>
            </li>
            <li className="flex items-center gap-2.5 text-[11px] text-slate-400">
              <SymbolDot color={UII_BAND_COLORS.Moderate} />
              <span>Infrastructure project</span>
            </li>
            <li className="flex items-center gap-2.5 text-[11px] text-slate-400">
              <SymbolDot color={FACILITY_COLOR} ring="#334155" />
              <span>Facility (secondary)</span>
            </li>
            <li className="flex items-center gap-2.5 text-[11px] text-slate-400">
              <SymbolDot color={DISTRICT_COLOR} ring="#475569" />
              <span>District label</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}

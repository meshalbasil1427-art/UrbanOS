import {
  UII_BAND_COLORS,
  UII_BAND_ORDER,
  URI_BAND_COLORS,
  URI_BAND_ORDER,
} from '../../lib/mapStyles'
import { UII_BAND_AR, URI_BAND_AR } from '../../lib/displayLabels'

function BandSwatch({ color }: { color: string }) {
  return (
    <span
      className="inline-block h-2 w-5 shrink-0 rounded-full"
      style={{ backgroundColor: color }}
    />
  )
}

function DotSwatch({ color }: { color: string }) {
  return (
    <span
      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/20"
      style={{ backgroundColor: color }}
    />
  )
}

function SquareSwatch({ color }: { color: string }) {
  return (
    <span
      className="inline-block h-2.5 w-2.5 shrink-0 rotate-0 rounded-[2px] ring-1 ring-white/20"
      style={{ backgroundColor: color }}
    />
  )
}

function RingSwatch({ color }: { color: string }) {
  return (
    <span
      className="inline-block h-3 w-3 shrink-0 rounded-full border-2 bg-transparent"
      style={{ borderColor: color }}
    />
  )
}

export function ArabicLegend() {
  return (
    <div className="rounded-lg border border-slate-800/80 bg-slate-900/40 p-3">
      <p className="text-xs font-semibold text-slate-400">دليل الرموز</p>

      <ul className="mt-3 space-y-2 text-xs text-slate-300">
        <li className="flex items-center justify-between gap-3">
          <span>مشروع</span>
          <DotSwatch color={UII_BAND_COLORS.Moderate} />
        </li>
        <li className="flex items-center justify-between gap-3">
          <span>مرفق</span>
          <SquareSwatch color="#94a3b8" />
        </li>
        <li className="flex items-center justify-between gap-3">
          <span>حي — حدود OSM للنموذج</span>
          <RingSwatch color="#64748b" />
        </li>
        <li className="flex items-center justify-between gap-3">
          <span>طريق (تصنيف URI)</span>
          <BandSwatch color={URI_BAND_COLORS.Fair} />
        </li>
      </ul>

      <div className="mt-3 grid gap-3 border-t border-slate-800/70 pt-3 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium text-slate-300">تصنيف URI (للطرق المحددة)</p>
          <ul className="mt-1.5 space-y-1">
            {URI_BAND_ORDER.map((band) => (
              <li key={band} className="flex items-center justify-end gap-2 text-xs text-slate-400">
                <span>{URI_BAND_AR[band]}</span>
                <BandSwatch color={URI_BAND_COLORS[band]} />
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-300">تصنيف UII (للمشاريع)</p>
          <ul className="mt-1.5 space-y-1">
            {UII_BAND_ORDER.map((band) => (
              <li key={band} className="flex items-center justify-end gap-2 text-xs text-slate-400">
                <span>{UII_BAND_AR[band]}</span>
                <DotSwatch color={UII_BAND_COLORS[band]} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

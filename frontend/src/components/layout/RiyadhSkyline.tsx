/**
 * Riyadh identity illustration — original SVG artwork, purely decorative.
 *
 * A restrained editorial skyline: Kingdom Centre as the primary landmark, a
 * simplified contemporary skyline, palm trees, curved roads and fine planning
 * geometry. It uses the spec's Riyadh art palette, sits quietly behind the
 * navigation footer, and never competes with operational content. Hidden from
 * assistive technology (aria-hidden) and static (no motion).
 *
 * No external/copyrighted assets — every shape is drawn here.
 */
export function RiyadhSkyline({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 220 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="presentation"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMax meet"
    >
      {/* Fine planning grid */}
      <g stroke="#CDBD9F" strokeWidth="0.5" opacity="0.35">
        <path d="M0 118H220" />
        <path d="M0 128H220" />
        <path d="M0 138H220" />
        <path d="M36 108V150" />
        <path d="M92 108V150" />
        <path d="M148 108V150" />
        <path d="M188 108V150" />
      </g>

      {/* Distant pale towers */}
      <g fill="#C5CCC5" opacity="0.6">
        <rect x="14" y="86" width="12" height="40" rx="1" />
        <rect x="30" y="74" width="9" height="52" rx="1" />
        <rect x="170" y="80" width="11" height="46" rx="1" />
        <rect x="188" y="70" width="10" height="56" rx="1" />
        <rect x="202" y="88" width="9" height="38" rx="1" />
      </g>

      {/* Secondary towers */}
      <g fill="#98AAA0" opacity="0.75">
        <rect x="44" y="66" width="13" height="60" rx="1" />
        <rect x="150" y="72" width="12" height="54" rx="1" />
        <rect x="132" y="84" width="10" height="42" rx="1" />
        <path d="M62 126V58l9 6v62z" />
      </g>

      {/* Al Faisaliah-style tapered tower */}
      <path d="M112 126 116 46 120 126z" fill="#98AAA0" opacity="0.8" />
      <circle cx="116" cy="44" r="3" fill="#98AAA0" opacity="0.8" />

      {/* Kingdom Centre — primary landmark */}
      <g>
        <path
          d="M84 126V50c0-3 2-5 5-5h10c3 0 5 2 5 5v76z"
          fill="#637D70"
        />
        {/* Signature arch opening */}
        <path
          d="M84 62c3 0 5.5-2.4 7.6-6.2C93.4 52.4 96 50.4 99 50.4s5.6 2 7.4 5.4C108.5 59.6 111 62 114 62"
          stroke="#3F6657"
          strokeWidth="2.4"
          fill="none"
        />
        <path d="M84 126V50c0-3 2-5 5-5" stroke="#3F6657" strokeWidth="1" opacity="0.5" fill="none" />
        {/* Floor lines */}
        <g stroke="#3F6657" strokeWidth="0.6" opacity="0.4">
          <path d="M84 78h20" />
          <path d="M84 90h20" />
          <path d="M84 102h20" />
          <path d="M84 114h20" />
        </g>
      </g>

      {/* Curved urban road + bridge */}
      <path
        d="M0 140C40 140 60 132 96 132S150 140 220 134"
        stroke="#B8A173"
        strokeWidth="2.2"
        fill="none"
        opacity="0.7"
      />
      <path
        d="M0 146C50 146 70 142 110 142S170 146 220 144"
        stroke="#B8A173"
        strokeWidth="1.2"
        fill="none"
        opacity="0.45"
      />

      {/* Saudi palm trees */}
      <g stroke="#64856F" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.85">
        <path d="M28 126v-12" />
        <path d="M28 114c-4-2-6-1-8-4M28 114c4-2 6-1 8-4M28 114c-3-3-3-6-5-8M28 114c3-3 3-6 5-8M28 114c0-4 0-7 0-9" />
        <path d="M196 126v-11" />
        <path d="M196 115c-4-2-6-1-8-4M196 115c4-2 6-1 8-4M196 115c-3-3-3-6-5-7M196 115c3-3 3-6 5-7M196 115c0-3 0-6 0-8" />
      </g>

      {/* Monitoring / decision nodes on the road network */}
      <g fill="#347563" opacity="0.5">
        <circle cx="96" cy="132" r="1.8" />
        <circle cx="150" cy="137" r="1.4" />
        <circle cx="52" cy="135" r="1.4" />
      </g>

      {/* Warm desert base */}
      <path d="M0 150h220v-2c-60 4-140 4-220 0z" fill="#D9C69F" opacity="0.5" />
    </svg>
  )
}

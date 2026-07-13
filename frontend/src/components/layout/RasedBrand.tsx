/** Native header brand: Arabic wordmark + radar observation mark. */
export function RasedBrand() {
  return (
    <span className="urban-brand" role="img" aria-label="منصة راصد">
      <span className="urban-brand-wordmark" aria-hidden="true">
        راصد
      </span>
      <svg
        className="urban-brand-mark"
        viewBox="0 0 32 32"
        width={32}
        height={32}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        <rect
          x="1.75"
          y="1.75"
          width="28.5"
          height="28.5"
          rx="7"
          stroke="currentColor"
          strokeWidth="1.4"
          className="urban-brand-mark__frame"
        />
        {/* Parabolic dish */}
        <path
          d="M8.8 20.6c.2-5.2 3.6-9.4 8.2-10.2 1.05 3.7-.15 8.1-3.45 10.85-1.25 1.05-2.7 1.65-4.05 1.65-.15-.75-.4-1.5-.7-2.3z"
          fill="currentColor"
          className="urban-brand-mark__dish"
        />
        <path
          d="M10.35 12.2c2.55.7 4.7 3.15 5.75 6.35"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          className="urban-brand-mark__rim"
        />
        {/* Mount / pedestal */}
        <path
          d="M12.2 22.4l3.3 2.55M10.9 25.1h7.2"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="urban-brand-mark__base"
        />
        {/* Radar signal arcs */}
        <path
          d="M17.1 11.45c1.35.55 2.4 1.85 2.85 3.4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          className="urban-brand-mark__signal urban-brand-mark__signal--inner"
        />
        <path
          d="M18.55 9.05c2.35 1.05 4.15 3.25 4.85 5.95"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
          className="urban-brand-mark__signal"
        />
        <path
          d="M20.35 6.35c3.2 1.45 5.55 4.4 6.35 7.95"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          className="urban-brand-mark__signal urban-brand-mark__signal--outer"
        />
      </svg>
    </span>
  )
}

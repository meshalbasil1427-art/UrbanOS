/**
 * Native RASED brand: Arabic wordmark + a custom civic symbol.
 *
 * The symbol is original artwork combining a curved urban road (echoing the
 * Arabic letter "ر"), a monitoring point, and a decision node with a sense of
 * forward motion. It deliberately avoids radar/fingerprint/AI/cyber tropes.
 * Colors follow the logo spec: road #347563, deep detail #1F4E42.
 */
export function RasedBrand({ withDescriptor = false }: { withDescriptor?: boolean }) {
  return (
    <span className="urban-brand" role="img" aria-label="منصة راصد — ذكاء القرار الحضري">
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
        {/* Curved road corridor — sweeps up and hooks like the letter ر */}
        <path
          d="M7 25.5c0-6 3.2-9.6 8.4-10.4 3.9-.6 6.1-2.2 6.1-5.1"
          stroke="#347563"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        {/* Fine parallel planning line */}
        <path
          d="M11.4 25.7c.1-3.9 2.1-6.2 5.6-6.9"
          stroke="#347563"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeOpacity="0.5"
          fill="none"
        />
        {/* Decision node at the road origin */}
        <circle cx="7" cy="25.5" r="2.4" fill="#1F4E42" />
        {/* Monitoring point at the corridor head */}
        <circle cx="21.5" cy="9.6" r="3.4" fill="#347563" />
        <circle cx="21.5" cy="9.6" r="1.35" fill="#FFFEFB" />
      </svg>
      <span className="urban-brand-text">
        <span className="urban-brand-wordmark" aria-hidden="true">
          راصد
        </span>
        {withDescriptor ? (
          <span className="urban-brand-descriptor" aria-hidden="true">
            ذكاء القرار الحضري
          </span>
        ) : null}
      </span>
    </span>
  )
}

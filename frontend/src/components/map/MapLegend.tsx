interface MapLegendProps {
  className?: string
}

/**
 * Restrained legend for the application-controlled map presentation —
 * explains the semantic colors used by road, project, and facility
 * layers so meaning isn't color-only. Purely a static overlay; does not
 * depend on the Google Maps canvas being loaded.
 */
export function MapLegend({ className }: MapLegendProps) {
  return (
    <div className={`map-legend${className ? ` ${className}` : ''}`} aria-label="دليل ألوان الخريطة">
      <p className="map-legend__title">دليل الخريطة</p>
      <ul className="map-legend__list">
        <li className="map-legend__item">
          <span className="map-legend__swatch map-legend__swatch--road-selected" aria-hidden="true" />
          طريق مختار
        </li>
        <li className="map-legend__item">
          <span className="map-legend__swatch map-legend__swatch--road-priority" aria-hidden="true" />
          طريق يحتاج أولوية
        </li>
        <li className="map-legend__item">
          <span className="map-legend__swatch map-legend__swatch--project" aria-hidden="true" />
          مشروع
        </li>
        <li className="map-legend__item">
          <span className="map-legend__swatch map-legend__swatch--facility" aria-hidden="true" />
          مرفق
        </li>
        <li className="map-legend__item">
          <span className="map-legend__swatch map-legend__swatch--district" aria-hidden="true" />
          حدود حي
        </li>
      </ul>
    </div>
  )
}

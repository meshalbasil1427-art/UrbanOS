interface MapLegendProps {
  className?: string
  mode: 'overview' | 'selection' | 'coordination'
  showFacilities: boolean
  showDistricts: boolean
}

/**
 * Restrained legend for the application-controlled map presentation —
 * explains the semantic colors used by road, project, and facility
 * layers so meaning isn't color-only. Purely a static overlay; does not
 * depend on the Google Maps canvas being loaded.
 */
export function MapLegend({ className, mode, showFacilities, showDistricts }: MapLegendProps) {
  return (
    <div className={`map-legend${className ? ` ${className}` : ''}`} aria-label="دليل ألوان الخريطة">
      <p className="map-legend__title">دليل الخريطة</p>
      <ul className="map-legend__list">
        <li className="map-legend__item">
          <span className="map-legend__swatch map-legend__swatch--road-selected" aria-hidden="true" />
          {mode === 'overview' ? 'طريق ذو أولوية' : mode === 'coordination' ? 'ممر التنسيق' : 'الطريق محل المراجعة'}
        </li>
        <li className="map-legend__item">
          <span className="map-legend__swatch map-legend__swatch--project" aria-hidden="true" />
          {mode === 'coordination' ? 'مشروعا الفرصة' : 'مشروع ذو أثر'}
        </li>
        {mode === 'coordination' ? <li className="map-legend__item">
          <span className="map-legend__swatch map-legend__swatch--coordination" aria-hidden="true" />
          علاقة تنسيق
        </li> : null}
        {showFacilities ? <li className="map-legend__item">
          <span className="map-legend__swatch map-legend__swatch--facility" aria-hidden="true" />
          مرفق متأثر
        </li> : null}
        {showDistricts ? <li className="map-legend__item">
          <span className="map-legend__swatch map-legend__swatch--district" aria-hidden="true" />
          سياق حي
        </li> : null}
      </ul>
    </div>
  )
}

import type { TomTomVisualLayerState } from '../../types/mapDecision'

interface TomTomLayerControlsProps {
  layers: TomTomVisualLayerState
  trafficError: boolean
  impactZoneAvailable: boolean
  onToggle: (key: keyof TomTomVisualLayerState) => void
}

export function TomTomLayerControls(props: TomTomLayerControlsProps) {
  const controls = [
    ['الحركة المرورية الحية', 'traffic'],
    ['الحوادث والإغلاقات', 'incidents'],
    ['جميع المشاريع', 'allProjects'],
    ['المرافق الحساسة', 'facilities'],
    ['طرق راصد', 'allRoads'],
    ['فرص التنسيق', 'coordination'],
    ['نطاق التأثر', 'impactZone'],
  ] as const
  return (
    <div className="tomtom-layer-controls" aria-label="طبقات خريطة TomTom">
      {controls.map(([label, key]) => (
        <button
          key={label}
          type="button"
          aria-pressed={props.layers[key]}
          className={props.layers[key] ? 'is-active' : ''}
          onClick={() => props.onToggle(key)}
          disabled={key === 'impactZone' && !props.impactZoneAvailable}
          title={key === 'impactZone' && !props.impactZoneAvailable ? 'حدد مشروعًا لعرض نطاق التأثر' : undefined}
        >
          {label}
        </button>
      ))}
      {props.trafficError ? <p role="status">تعذر تحميل طبقة الحركة؛ الخريطة الأساسية مستمرة.</p> : null}
    </div>
  )
}

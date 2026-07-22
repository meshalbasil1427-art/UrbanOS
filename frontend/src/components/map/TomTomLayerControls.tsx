interface TomTomLayerControlsProps {
  trafficVisible: boolean
  incidentsVisible: boolean
  projectsVisible: boolean
  priorityRoadsOnly: boolean
  facilitiesVisible: boolean
  coordinationVisible: boolean
  trafficError: boolean
  onTrafficToggle: () => void
  onIncidentsToggle: () => void
  onProjectsToggle: () => void
  onPriorityRoadsToggle: () => void
  onFacilitiesToggle: () => void
  onCoordinationToggle: () => void
}

export function TomTomLayerControls(props: TomTomLayerControlsProps) {
  const controls = [
    ['الحركة المرورية الحية', props.trafficVisible, props.onTrafficToggle],
    ['الحوادث والإغلاقات', props.incidentsVisible, props.onIncidentsToggle],
    ['مشاريع راصد', props.projectsVisible, props.onProjectsToggle],
    ['الطرق ذات الأولوية', props.priorityRoadsOnly, props.onPriorityRoadsToggle],
    ['المرافق', props.facilitiesVisible, props.onFacilitiesToggle],
    ['فرص التنسيق', props.coordinationVisible, props.onCoordinationToggle],
  ] as const
  return (
    <div className="tomtom-layer-controls" aria-label="طبقات خريطة TomTom">
      {controls.map(([label, active, onClick]) => (
        <button key={label} type="button" aria-pressed={active} className={active ? 'is-active' : ''} onClick={onClick}>
          {label}
        </button>
      ))}
      {props.trafficError ? <p role="status">تعذر تحميل طبقة الحركة؛ الخريطة الأساسية مستمرة.</p> : null}
    </div>
  )
}

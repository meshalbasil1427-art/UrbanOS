import { projectTypeLabelAr, roadNameLabelAr } from '../../lib/displayLabels'
import {
  projectImpactStatusAr,
  roadReliabilityStatusAr,
} from '../../lib/mapCopy'
import type { MapSelection, UIIResult, URIResult } from '../../types/api'
import type { CoordinationMapContext } from './MapView'
import type { TomTomEvidenceState } from '../../types/tomTom'
import { LiveTrafficEvidence } from '../traffic/LiveTrafficEvidence'

interface MapContextCardProps {
  selection: MapSelection | null
  coordination: CoordinationMapContext | null
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  canOpenBeforeYouDig: boolean
  onBeforeYouDig: () => void
  liveEvidence: TomTomEvidenceState
  onRefreshLiveEvidence: () => void
}

export function MapContextCard({
  selection,
  coordination,
  uriByRoadId,
  uiiByProjectId,
  canOpenBeforeYouDig,
  onBeforeYouDig,
  liveEvidence,
  onRefreshLiveEvidence,
}: MapContextCardProps) {
  if (coordination) {
    return (
      <aside className="map-context-card" aria-label="سياق فرصة التنسيق">
        <p className="map-context-card__eyebrow">فرصة تنسيق محددة</p>
        <p className="map-context-card__title">{coordination.labels[0]} × {coordination.labels[1]}</p>
        <p>المشروعان والممر المرتبط بهما بارزان على الخريطة.</p>
        {coordination.score != null ? <strong dir="ltr">UOI {coordination.score}/100</strong> : null}
      </aside>
    )
  }
  if (!selection) return null

  if (selection.type === 'road') {
    const uri = uriByRoadId.get(selection.road.road_id)
    return (
      <aside className="map-context-card" aria-label="سياق الطريق المحدد">
        <p className="map-context-card__eyebrow">طريق محل المراجعة</p>
        <p className="map-context-card__title">{roadNameLabelAr(selection.road.road_name)}</p>
        <p>{roadReliabilityStatusAr(uri?.final_score)}{uri ? ` · ${uri.final_score}/100` : ''}</p>
        <LiveTrafficEvidence evidence={liveEvidence} onRefresh={onRefreshLiveEvidence} compact />
        {canOpenBeforeYouDig ? <button type="button" onClick={onBeforeYouDig}>فتح تقييم ما قبل التنفيذ</button> : null}
      </aside>
    )
  }

  if (selection.type === 'project') {
    const uii = uiiByProjectId.get(selection.project.project_id)
    return (
      <aside className="map-context-card" aria-label="سياق المشروع المحدد">
        <p className="map-context-card__eyebrow">مشروع محدد</p>
        <p className="map-context-card__title">{projectTypeLabelAr(selection.project.project_type)}</p>
        <p>{projectImpactStatusAr(uii?.band)}{uii ? ` · ${uii.final_score}/100` : ''}</p>
        <LiveTrafficEvidence evidence={liveEvidence} onRefresh={onRefreshLiveEvidence} compact />
        {canOpenBeforeYouDig ? <button type="button" onClick={onBeforeYouDig}>فحص الطريق قبل التنفيذ</button> : null}
      </aside>
    )
  }

  return null
}

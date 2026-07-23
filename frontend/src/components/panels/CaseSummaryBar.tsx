import {
  districtLabelAr,
  facilityNameLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
} from '../../lib/displayLabels'
import { coordinationLevelAr, projectImpactStatusAr, roadReliabilityStatusAr } from '../../lib/mapCopy'
import type { CockpitCase } from '../../types/cockpitCase'
import type { MapSelection, UIIResult, URIResult } from '../../types/api'

interface CaseSummaryBarProps {
  selection: MapSelection | null
  cockpitCase: CockpitCase
  uriByRoadId: Map<string, URIResult>
  uiiByProjectId: Map<string, UIIResult>
  canOpenBeforeYouDig: boolean
  onBeforeYouDig: () => void
  onReset: () => void
  judgeMode: boolean
  onJudgeModeToggle: () => void
}

export function CaseSummaryBar({
  selection,
  cockpitCase,
  uriByRoadId,
  uiiByProjectId,
  canOpenBeforeYouDig,
  onBeforeYouDig,
  onReset,
  judgeMode,
  onJudgeModeToggle,
}: CaseSummaryBarProps) {
  let eyebrow = 'نطاق القرار البلدي'
  let title = 'اختر طريقًا أو مشروعًا لبدء المراجعة'
  let context = 'ابدأ بالطريق، ثم افحص أثر المشروع وفرص التنسيق قبل التنفيذ.'
  let score: number | undefined
  let scoreLabel = 'حالة مفتوحة'

  if (selection?.type === 'road') {
    const uri = uriByRoadId.get(selection.road.road_id)
    eyebrow = 'حالة طريق'
    title = roadNameLabelAr(selection.road.road_name)
    context = `${districtLabelAr(selection.road.district)} · يوصى بمراجعة التوقيت وخطة إدارة الحركة.`
    score = uri?.final_score
    scoreLabel = roadReliabilityStatusAr(uri?.final_score)
  } else if (selection?.type === 'project') {
    const uii = uiiByProjectId.get(selection.project.project_id)
    eyebrow = 'حالة مشروع'
    title = projectTypeLabelAr(selection.project.project_type)
    context = `على ${selection.project.road_id} · راجع نطاق التأثر والمرافق قبل التنفيذ.`
    score = uii?.final_score
    scoreLabel = projectImpactStatusAr(uii?.band)
  } else if (selection?.type === 'facility') {
    eyebrow = 'مرفق ضمن نطاق المراجعة'
    title = facilityNameLabelAr(selection.facility.facility_name)
    context = `مرتبط بالطريق ${selection.facility.road_id} ضمن بيانات النموذج.`
  } else if (
    (cockpitCase.status === 'ready' || cockpitCase.status === 'partial') &&
    cockpitCase.value.kind === 'coordination'
  ) {
    eyebrow = 'فرصة تنسيق'
    title = cockpitCase.value.projectLabelsAr.join(' + ')
    score = cockpitCase.value.evidence.uoi?.score
    scoreLabel = coordinationLevelAr(cockpitCase.value.evidence.uoi?.band)
    context = 'راجع النافذة الزمنية والأثر المشترك؛ لا يدمج راصد المشاريع ولا يعيد جدولتها.'
  }

  return (
    <section className="case-summary-bar" aria-label="ملخص الحالة البلدية">
      <div className="case-summary-bar__identity">
        <p>{eyebrow}</p>
        <p className="case-summary-bar__title">{title}</p>
        <span>{context}</span>
      </div>
      <div className="case-summary-bar__decision">
        {score != null ? <strong dir="ltr" className="tabular-nums">{score}<small>/100</small></strong> : null}
        <span>{scoreLabel}</span>
      </div>
      <div className="case-summary-bar__actions">
        <button type="button" onClick={onBeforeYouDig} disabled={!canOpenBeforeYouDig}>تقييم ما قبل التنفيذ</button>
        <button type="button" onClick={onJudgeModeToggle} className="is-secondary" aria-pressed={judgeMode}>{judgeMode ? 'إنهاء العرض' : 'وضع العرض'}</button>
        <button type="button" onClick={onReset} className="is-secondary">إعادة الضبط</button>
      </div>
    </section>
  )
}

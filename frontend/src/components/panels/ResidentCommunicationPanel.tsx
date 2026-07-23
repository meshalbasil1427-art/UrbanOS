import { useEffect, useMemo, useState } from 'react'

import {
  agencyLabelAr,
  districtLabelAr,
  facilityNameLabelAr,
  projectTypeLabelAr,
  roadNameLabelAr,
} from '../../lib/displayLabels'
import type {
  FacilityGeoResponse,
  ProjectDecisionInsight,
  ProjectGeoResponse,
  ProjectResponse,
  RoadGeoResponse,
} from '../../types/api'
import type { ProjectImpactZone } from '../../types/mapDecision'

interface ResidentCommunicationPanelProps {
  open: boolean
  project: ProjectGeoResponse | null
  operational?: ProjectResponse
  road?: RoadGeoResponse
  decision: ProjectDecisionInsight | null
  impactZone: ProjectImpactZone | null
  facilities: FacilityGeoResponse[]
  onClose: () => void
  onShowImpactZone: () => void
}

function formatDate(value: string | undefined): string | null {
  if (!value) return null
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat('ar-SA', { dateStyle: 'medium' }).format(date)
}

export function ResidentCommunicationPanel({
  open,
  project,
  operational,
  road,
  decision,
  impactZone,
  facilities,
  onClose,
  onShowImpactZone,
}: ResidentCommunicationPanelProps) {
  const [copied, setCopied] = useState(false)
  const recommended = decision?.flags.some(
    (flag) => flag.flag_type === 'PublicCommunicationPriorityFlag' && flag.triggered,
  ) ?? false
  const affectedFacilities = useMemo(
    () => facilities.filter((facility) =>
      impactZone?.affectedFacilityIds.includes(facility.facility_id),
    ),
    [facilities, impactZone?.affectedFacilityIds],
  )
  useEffect(() => setCopied(false), [project?.project_id])
  const message = useMemo(() => {
    if (!project) return ''
    const district = road?.district ? districtLabelAr(road.district) : null
    const start = formatDate(operational?.planned_start)
    const end = formatDate(operational?.planned_end)
    const schedule = start && end
      ? `، ابتداءً من ${start} وحتى ${end}`
      : start ? `، ابتداءً من ${start}` : ''
    const nearbyFacilities = affectedFacilities
      .slice(0, 3)
      .map((facility) => facilityNameLabelAr(facility.facility_name))
    const facilitiesLine = nearbyFacilities.length > 0
      ? `المرافق الأعلى أولوية للمراجعة ضمن النطاق: ${nearbyFacilities.join('، ')}.`
      : null
    const lines = [
      district ? `تنبيه لسكان ${district}` : 'تنبيه لمستخدمي الطريق',
      '',
      `نود إشعاركم ببدء أعمال ${projectTypeLabelAr(project.project_type)} على ${roadNameLabelAr(road?.road_name)}${schedule}.`,
      '',
      'قد ينتج عن الأعمال تأثير مؤقت على الحركة المرورية والوصول إلى بعض المواقع ضمن النطاق المحيط بالمشروع.',
      facilitiesLine,
      '',
      'نعتذر عن الإزعاج، ونشكر لكم تعاونكم.',
      operational?.agency ? `الجهة المنفذة: ${agencyLabelAr(operational.agency, project.project_type)}` : null,
    ]
    return lines.filter((line): line is string => line != null).join('\n')
  }, [affectedFacilities, project, operational, road])

  if (!open || !project) return null

  const copyMessage = async () => {
    await navigator.clipboard.writeText(message)
    setCopied(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(30,41,37,0.45)] p-3 backdrop-blur-[3px] sm:items-center">
      <section role="dialog" aria-modal="true" aria-labelledby="resident-communication-title" className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-[var(--border-default)] bg-[var(--surface-primary)] shadow-[0_24px_80px_rgba(30,41,37,0.14)]">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface-primary)]/95 px-5 py-4 backdrop-blur">
          <div>
            <p className="text-xs font-semibold text-[var(--urban-cyan)]">التواصل الاستباقي مع السكان</p>
            <h2 id="resident-communication-title" className="mt-1 text-2xl font-bold text-[var(--urban-text)]">معاينة إشعار السكان</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-[var(--border-default)] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[var(--urban-cyan)]">العودة للتقييم</button>
        </header>

        <div className="space-y-4 p-5">
          <section className={`rounded-xl border p-4 ${recommended ? 'border-[var(--border-warning)] bg-[var(--surface-warning)]' : 'border-[var(--border-default)] bg-[var(--surface-secondary)]'}`}>
            <p className="text-xs font-semibold text-[var(--urban-text-muted)]">حالة التوصية</p>
            <h3 className="mt-2 text-lg font-bold text-[var(--urban-text)]">{recommended ? 'يوصى بإشعار السكان قبل التنفيذ' : 'لا تظهر أولوية مرتفعة للتواصل المجتمعي في هذه الحالة'}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--urban-text-muted)]">{recommended ? 'نظرًا إلى أثر المشروع ووقوعه ضمن نطاق يحتوي على مرافق حساسة، يوصى بإشعار السكان ومستخدمي الطريق قبل بدء التنفيذ.' : 'يمكن للمراجع تفعيل الإشعار يدويًا عند الحاجة، ويظل الاعتماد للجهة المختصة.'}</p>
            <p className="mt-3 text-sm font-semibold text-[var(--urban-text)]">التوقيت المقترح: قبل بدء التنفيذ بـ72 ساعة، ثم عند أي تغيير في المدة أو الإغلاق.</p>
          </section>

          <section className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-4">
            <h3 className="text-sm font-bold">نطاق الإشعار المقترح</h3>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <div><dt className="text-[var(--urban-text-muted)]">الطريق</dt><dd>{roadNameLabelAr(road?.road_name)}</dd></div>
              <div><dt className="text-[var(--urban-text-muted)]">الحي</dt><dd>{districtLabelAr(road?.district)}</dd></div>
              <div><dt className="text-[var(--urban-text-muted)]">النطاق الممتد</dt><dd>{impactZone ? `${impactZone.extendedRadiusMeters} مترًا` : 'غير متوفر لهذه الحالة'}</dd></div>
              <div><dt className="text-[var(--urban-text-muted)]">المرافق المتأثرة</dt><dd>{affectedFacilities.length > 0 ? affectedFacilities.map((facility) => facilityNameLabelAr(facility.facility_name)).join('، ') : 'لا توجد مرافق محددة داخل النطاق الحالي'}</dd></div>
            </dl>
            <button type="button" onClick={onShowImpactZone} className="mt-3 text-sm font-bold text-[var(--urban-cyan)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-[var(--urban-cyan)]">معاينة النطاق على الخريطة</button>
          </section>

          <section className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-4">
            <h3 className="text-sm font-bold">نص الرسالة المقترح</h3>
            <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-7 text-[var(--urban-text-muted)]">{message}</pre>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => void copyMessage()} className="urban-cta">{copied ? 'تم نسخ نص الإشعار' : 'نسخ نص الإشعار'}</button>
              <button type="button" disabled title="الإرسال الفعلي يتطلب تكاملًا مع قنوات التواصل الحكومية واعتماد الجهة المختصة." className="rounded-xl border border-[var(--border-strong)] px-4 py-2 text-sm text-[var(--text-muted)] disabled:cursor-not-allowed">إرسال الإشعار · غير متاح في النموذج</button>
            </div>
            <p aria-live="polite" className="sr-only">{copied ? 'تم نسخ نص الإشعار' : ''}</p>
            <p className="mt-3 text-xs text-[var(--urban-text-muted)]">قنوات مقترحة: رسالة نصية SMS · إشعار تطبيق بلدي · بريد إلكتروني عند توفره · قناة حكومية معتمدة. لا يخزن راصد بيانات مستلمين.</p>
          </section>

          <details className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-secondary)] p-4">
            <summary className="cursor-pointer text-sm font-bold focus-visible:outline-2 focus-visible:outline-[var(--urban-cyan)]">التكامل المستقبلي مع العنوان الوطني</summary>
            <p className="mt-3 text-sm leading-relaxed text-[var(--urban-text-muted)]">يمكن مستقبلًا تحديد المباني والمنشآت الواقعة ضمن نطاق التأثر عبر تكامل معتمد مع العنوان الوطني، بعد استكمال الصلاحيات ومتطلبات الخصوصية.</p>
            <ol className="mt-3 grid gap-2 text-sm text-[var(--urban-text)] sm:grid-cols-3">
              <li>نطاق المشروع</li><li>احتساب نطاق التأثر المحتمل</li><li>تحديد المباني والمنشآت المتقاطعة</li><li>مطابقة العناوين عبر تكامل حكومي معتمد</li><li>مراجعة المسؤول</li><li>الإرسال عبر قناة حكومية</li>
            </ol>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-lg bg-[var(--brand-soft)] p-3"><strong>منفذ في النموذج</strong><p className="mt-1 text-[var(--urban-text-muted)]">نطاق التأثر، الأحياء والمرافق، ومعاينة الإشعار.</p></div>
              <div className="rounded-lg bg-[var(--surface-secondary)] p-3"><strong>يتطلب تكاملًا مستقبليًا</strong><p className="mt-1 text-[var(--urban-text-muted)]">العناوين الفعلية، بيانات المستفيدين، الإرسال، وتوثيق التسليم.</p></div>
            </div>
          </details>
        </div>
      </section>
    </div>
  )
}

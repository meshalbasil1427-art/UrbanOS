import { useEffect } from 'react'

import type { CockpitCase } from '../../types/cockpitCase'

interface CockpitCaseNoticeProps {
  cockpitCase: CockpitCase
  onClose: () => void
}

export function CockpitCaseNotice({
  cockpitCase,
  onClose,
}: CockpitCaseNoticeProps) {
  const visible =
    cockpitCase.status === 'loading' ||
    cockpitCase.status === 'unavailable' ||
    cockpitCase.status === 'error' ||
    ((cockpitCase.status === 'ready' || cockpitCase.status === 'partial') &&
      cockpitCase.value.kind === 'coordination')

  useEffect(() => {
    if (!visible) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, visible])

  if (
    cockpitCase.status === 'neutral' ||
    ((cockpitCase.status === 'ready' || cockpitCase.status === 'partial') &&
      cockpitCase.value.kind !== 'coordination')
  ) {
    return null
  }

  let eyebrow = 'حالة الرابط'
  let title = 'جاري استعادة الحالة المطلوبة'
  let detail = 'يتم حل الرابط مقابل البيانات المتاحة حاليًا.'
  let score: number | undefined

  if (cockpitCase.status === 'unavailable') {
    title = 'الحالة المطلوبة غير متاحة'
    detail = cockpitCase.reason
  } else if (cockpitCase.status === 'error') {
    title = 'تعذر استعادة الحالة المطلوبة'
    detail = cockpitCase.message
  } else if (
    cockpitCase.status === 'ready' ||
    cockpitCase.status === 'partial'
  ) {
    if (cockpitCase.value.kind !== 'coordination') return null
    eyebrow = 'فرصة تنسيق'
    title = cockpitCase.value.projectLabelsAr.join(' + ')
    const uoi = cockpitCase.value.evidence.uoi
    score = uoi?.score
    detail =
      uoi?.availability === 'loading'
        ? 'جاري تحميل دليل فرصة التنسيق.'
        : uoi?.availability === 'available'
          ? 'عرض انتقالي للقراءة فقط. لا يدمج المشاريع ولا يغيّر جدولها.'
          : 'المشروعان متاحان، لكن دليل فرصة التنسيق غير متوفر حاليًا.'
  }

  return (
    <aside className="decision-drawer" aria-label="تفاصيل حالة الرابط">
      <div className="flex items-start justify-between gap-3 border-b border-[rgba(64,130,230,0.24)] px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[var(--urban-cyan)]">
            {eyebrow}
          </p>
          <h2 className="mt-1 text-lg font-bold text-[var(--urban-text)]">
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق تفاصيل حالة الرابط"
          className="rounded-lg border border-[rgba(64,130,230,0.3)] px-2 py-1 text-sm text-[var(--urban-text-muted)]"
        >
          إغلاق
        </button>
      </div>
      <div className="decision-drawer__body space-y-3">
        {score !== undefined ? (
          <p className="text-sm text-[var(--urban-text)]">
            مؤشر فرصة التنسيق: <span className="tabular-nums">{score}</span> من
            100
          </p>
        ) : null}
        <p className="text-sm leading-relaxed text-[var(--urban-text-muted)]">
          {detail}
        </p>
      </div>
    </aside>
  )
}

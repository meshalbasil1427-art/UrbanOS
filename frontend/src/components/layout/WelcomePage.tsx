import { useEffect, useRef } from 'react'

import { RasedBrand } from './RasedBrand'
import { RiyadhSkyline } from './RiyadhSkyline'

interface WelcomePageProps {
  /** Enter the operational product (Operational Overview first). */
  onEnter: () => void
  /** Data-snapshot / connection descriptor shown as a quiet status line. */
  statusLabel?: string
}

const CAPABILITIES = [
  {
    title: 'تقييم موثوقية الطريق',
    body: 'قراءة جاهزية الطريق قبل استقبال أعمال جديدة.',
  },
  {
    title: 'قياس أثر المشروع',
    body: 'فهم مستوى الأثر على الحركة والمرافق والسكان.',
  },
  {
    title: 'كشف فرص التنسيق',
    body: 'إظهار العلاقات بين المشاريع على نفس الممر.',
  },
]

/**
 * Real product entry page (not a modal): Welcome → Operational Overview → Map.
 * A prominent, recognizable Riyadh / Kingdom Centre composition anchors the
 * hero while staying quieter than the heading and the primary action.
 */
export function WelcomePage({ onEnter, statusLabel }: WelcomePageProps) {
  const primaryRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    primaryRef.current?.focus()
  }, [])

  return (
    <div dir="rtl" lang="ar" className="rased-welcome">
      <div className="rased-welcome__frame">
        <div className="rased-welcome__content">
          <div className="rased-welcome__brand">
            <RasedBrand withDescriptor />
          </div>

          <span className="rased-welcome__status">
            {statusLabel ?? 'نموذج تشغيلي قابل للاستعراض'}
          </span>

          <h1 className="rased-welcome__title">
            راصد يحوّل بيانات الطرق والمشاريع إلى قرار بلدي استباقي قبل بدء الحفر.
          </h1>

          <p className="rased-welcome__lead">
            منصة عربية لدعم مراجعة مشاريع البنية التحتية، وكشف التعارضات، وفهم
            أثر المشروع قبل بدء التنفيذ.
          </p>

          <div className="rased-welcome__actions">
            <button
              ref={primaryRef}
              type="button"
              className="rased-btn rased-btn--primary rased-btn--lg"
              onClick={onEnter}
            >
              الدخول إلى مركز القرار البلدي
            </button>
            <button
              type="button"
              className="rased-btn rased-btn--secondary rased-btn--lg"
              onClick={onEnter}
            >
              استعراض النظرة العامة
            </button>
          </div>

          <p className="rased-welcome__truth">
            راصد يدعم قرار المسؤول البلدي ولا يستبدل صاحب الصلاحية.
          </p>

          <ul className="rased-welcome__capabilities">
            {CAPABILITIES.map((capability) => (
              <li key={capability.title}>
                <span className="rased-welcome__capability-mark" aria-hidden="true" />
                <div>
                  <strong>{capability.title}</strong>
                  <span>{capability.body}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="rased-welcome__art" aria-hidden="true">
          <RiyadhSkyline className="rased-welcome__skyline" />
        </div>
      </div>
    </div>
  )
}

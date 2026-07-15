import {
  PHASED_JOURNEY_NOTE_AR,
  PROTOTYPE_DISCLAIMER_AR,
  formatDatasetCountsAr,
} from '../../lib/displayLabels'
import type { ProductStep } from '../../lib/productSteps'

interface StageOverviewViewProps {
  apiConnected: boolean
  counts: Record<string, number> | null
  onNavigate: (step: ProductStep) => void
}

const CAPABILITIES: {
  title: string
  description: string
  step: ProductStep
  ctaLabel: string
  accent: string
}[] = [
  {
    title: 'ملف شارع موحّد',
    description:
      'هوية الطريق، موثوقية الطريق، المشاريع، المرافق، البلاغات، والجهات المشاركة في سياق واحد.',
    step: 'roadFile',
    ctaLabel: 'فتح جواز الشارع ←',
    accent: 'border-sky-700/40 bg-sky-950/20',
  },
  {
    title: 'خط زمني تشغيلي',
    description:
      'ما حدث وما سيحدث على الطريق — صيانة، بلاغات، ومشاريع مبنية على البيانات المتوفرة فقط.',
    step: 'roadFile',
    ctaLabel: 'فتح الخط الزمني ←',
    accent: 'border-violet-700/40 bg-violet-950/20',
  },
  {
    title: 'كشف تعارضات المشاريع',
    description:
      'فرص تنسيق بين الجهات على نفس الممر أو ممرات متجاورة — للمراجعة وليس قرارًا نهائيًا.',
    step: 'conflicts',
    ctaLabel: 'فتح فرص التنسيق ←',
    accent: 'border-amber-700/40 bg-amber-950/20',
  },
  {
    title: 'تحليل أثر مروري',
    description:
      'مستوى أثر المشروع، الطرق المتأثرة، إشارات المراجعة، ونوافذ تنفيذ/مسارات بديلة مبدئية عند توفر البيانات.',
    step: 'trafficImpact',
    ctaLabel: 'عرض أثر المشروع ←',
    accent: 'border-orange-700/40 bg-orange-950/20',
  },
]

export function StageOverviewView({
  apiConnected,
  counts,
  onNavigate,
}: StageOverviewViewProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-6">
      <header className="rounded-2xl border border-sky-800/40 bg-gradient-to-l from-sky-950/30 via-slate-900/80 to-slate-900/80 p-6 md:p-8">
        <p className="text-sm font-semibold text-sky-300">منصة راصد — لوحة القرار البلدي</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-50 md:text-4xl">
          منصة ذكية لدعم القرار قبل تنفيذ المشاريع البلدية
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-300">
          منصة راصد تجمع بيانات الطرق والمشاريع والبلاغات والمرافق في رحلة عربية واحدة تساعد
          البلدية على تحديد أولويات المراجعة والتنسيق بين الجهات وفهم الأثر المروري — دون
          ادعاء قرارات تنفيذية نهائية.
        </p>
      </header>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {CAPABILITIES.map((capability) => (
          <button
            key={capability.title}
            type="button"
            onClick={() => onNavigate(capability.step)}
            className={`rounded-xl border p-5 text-right transition hover:ring-1 hover:ring-slate-600 ${capability.accent}`}
          >
            <h2 className="text-lg font-bold text-slate-100">{capability.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{capability.description}</p>
            <span className="mt-3 inline-block text-xs font-medium text-sky-300">
              {capability.ctaLabel}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('roadFile')}
          className="rounded-xl bg-sky-600/90 px-6 py-3 text-sm font-semibold text-white transition hover:bg-sky-500"
        >
          ابدأ من ملف الشارع
        </button>
        <button
          type="button"
          onClick={() => onNavigate('map')}
          className="rounded-xl border border-slate-700 bg-slate-900/60 px-6 py-3 text-sm font-medium text-slate-300 transition hover:border-slate-500"
        >
          الخريطة المكانية (دليل مساند)
        </button>
      </div>

      <div className="mt-8 rounded-xl border border-sky-900/40 bg-sky-950/20 p-5">
        <p className="text-base leading-relaxed text-sky-100">{PHASED_JOURNEY_NOTE_AR}</p>
      </div>

      <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/50 p-5">
        <p className="text-sm font-semibold text-slate-400">حالة النظام</p>
        <p className="mt-2 text-base text-slate-200">
          {apiConnected
            ? 'البيانات التشغيلية متصلة — جاهزة للمراجعة.'
            : 'تعذر الاتصال بالخدمة — تحقق من تشغيل الواجهة الخلفية.'}
        </p>
        {counts ? (
          <p className="mt-2 text-sm text-slate-500">{formatDatasetCountsAr(counts)}</p>
        ) : null}
      </div>

      <p className="mt-8 text-xs leading-relaxed text-slate-500">{PROTOTYPE_DISCLAIMER_AR}</p>
    </div>
  )
}

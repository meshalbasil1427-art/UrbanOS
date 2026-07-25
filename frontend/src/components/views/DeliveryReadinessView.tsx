import { useState } from 'react'

import { formatDatasetCountsAr } from '../../lib/displayLabels'

type DeliveryTab = 'readiness' | 'measurement' | 'pilot'

interface DeliveryReadinessViewProps {
  apiConnected: boolean
  counts: Record<string, number>
}

const PILOT_WEEKS = [
  ['1–2', 'تثبيت النطاق والجهات', 'اعتماد منطقتين تجريبيتين، مسؤول بيانات، ومسار مراجعة بشري.'],
  ['3–4', 'ربط البيانات والتحقق المكاني', 'مطابقة معرفات الطرق والمشاريع وتدقيق هندسة الممرات مع البلدية.'],
  ['5–6', 'تشغيل حالات ما قبل التنفيذ', 'مراجعة حالات حقيقية دون كتابة خلفية أو اعتماد آلي.'],
  ['7–8', 'قياس الأثر التشغيلي', 'زمن المراجعة، فرص التنسيق المؤكدة، واكتمال الأدلة.'],
  ['9–10', 'قرار التوسع', 'تقرير نتائج، ضوابط تشغيل، وخطة تكامل مع سير العمل البلدي.'],
] as const

export function DeliveryReadinessView({ apiConnected, counts }: DeliveryReadinessViewProps) {
  const [tab, setTab] = useState<DeliveryTab>('readiness')
  return (
    <div className="delivery-workspace">
      <header className="delivery-workspace__header">
        <div><p>جاهزية المنتج والتشغيل</p><h1>من نموذج قرار قابل للعرض إلى تجربة بلدية قابلة للقياس</h1></div>
        <span className={apiConnected ? 'is-ready' : 'is-blocked'}>{apiConnected ? 'الخدمات الأساسية متصلة' : 'يوجد انقطاع في الخدمات'}</span>
      </header>
      <nav aria-label="أقسام جاهزية المنتج" className="delivery-tabs">
        <button type="button" aria-current={tab === 'readiness' ? 'page' : undefined} onClick={() => setTab('readiness')}>جاهزية العرض</button>
        <button type="button" aria-current={tab === 'measurement' ? 'page' : undefined} onClick={() => setTab('measurement')}>قياس أثر المنتج</button>
        <button type="button" aria-current={tab === 'pilot' ? 'page' : undefined} onClick={() => setTab('pilot')}>خطة تجريبية 10 أسابيع</button>
      </nav>

      {tab === 'readiness' ? <section className="delivery-panel">
        <div className="delivery-panel__lead"><p>حكم الجاهزية</p><h2>جاهز لعرض تجريبي مضبوط — وليس تشغيلًا بلديًا إنتاجيًا بعد</h2><span>{formatDatasetCountsAr(counts)}</span></div>
        <div className="delivery-check-grid">
          <article className="is-pass"><strong>جاهز</strong><h3>رحلات القرار الأساسية</h3><p>R001، تنسيق P001+P002، وأثر P002 قابلة للاستعادة من الرابط مع أدلة تفسيرية.</p></article>
          <article className="is-pass"><strong>جاهز</strong><h3>مراجعة بشرية صريحة</h3><p>لا اعتماد آلي ولا إرسال فعلي؛ التوصيات قابلة للنسخ والطباعة للمراجعة.</p></article>
          <article className="is-condition"><strong>مشروط</strong><h3>الدقة المكانية</h3><p>الهندسة المتوافقة مع المصدر تظهر، والممرات التقريبية غير الموثوقة مخفية بوضوح.</p></article>
          <article className="is-blocked"><strong>غير جاهز إنتاجيًا</strong><h3>التكامل المؤسسي</h3><p>لا توجد صلاحيات مستخدمين أو GIS بلدي رسمي أو كتابة خلفية أو تكامل اعتماد.</p></article>
        </div>
      </section> : null}

      {tab === 'measurement' ? <section className="delivery-panel">
        <div className="delivery-panel__lead"><p>إطار قياس أثر المنتج</p><h2>نقيس جودة المراجعة والتنسيق، لا ندّعي خفض الازدحام دون خط أساس</h2></div>
        <div className="measurement-table" role="table" aria-label="مؤشرات قياس أثر المنتج">
          <div role="row"><strong role="columnheader">المؤشر</strong><strong role="columnheader">المتوفر الآن</strong><strong role="columnheader">المطلوب في التجربة</strong></div>
          <div role="row"><span>زمن مراجعة الحالة</span><span>غير مقاس</span><span>وقت فتح الحالة حتى قرار المراجع</span></div>
          <div role="row"><span>فرص التنسيق المؤكدة</span><span>إشارات UOI نموذجية</span><span>تأكيد أو رفض بشري مع السبب</span></div>
          <div role="row"><span>اكتمال أدلة ما قبل التنفيذ</span><span>طريق، مشروع، مرافق، حركة</span><span>نسبة الحالات المستوفية لمصادر البلدية</span></div>
          <div role="row"><span>أثر الحركة بعد التنفيذ</span><span>لا يوجد خط أساس تاريخي</span><span>زمن رحلة قبل/بعد من مصدر معتمد</span></div>
        </div>
        <p className="delivery-disclosure">لا تُعرض وعود رقمية عن خفض التأخير أو التكاليف؛ تُحدد أهداف التجربة بعد جمع خط أساس معتمد.</p>
      </section> : null}

      {tab === 'pilot' ? <section className="delivery-panel">
        <div className="delivery-panel__lead"><p>خطة تجريبية من 8–12 أسبوعًا</p><h2>مسار مقترح لمدة 10 أسابيع مع بوابات قرار قابلة للإيقاف</h2></div>
        <ol className="pilot-timeline">{PILOT_WEEKS.map(([weeks, title, body]) => <li key={weeks}><span>الأسبوع {weeks}</span><div><h3>{title}</h3><p>{body}</p></div></li>)}</ol>
        <div className="pilot-guardrails"><strong>ضوابط النجاح</strong><span>مسؤول قرار بشري</span><span>لا كتابة في الأنظمة المصدرية</span><span>تدقيق هندسي قبل العرض</span><span>قياس دون ادعاءات مسبقة</span></div>
      </section> : null}
    </div>
  )
}

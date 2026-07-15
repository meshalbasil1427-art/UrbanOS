import { useState } from 'react'

import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Divider } from '../components/ui/Divider'
import { EmptyState } from '../components/ui/EmptyState'
import { IconButton } from '../components/ui/IconButton'
import { MetricBlock } from '../components/ui/MetricBlock'
import { SectionHeading } from '../components/ui/SectionHeading'
import { Skeleton } from '../components/ui/Skeleton'
import { StatusLabel } from '../components/ui/StatusLabel'
import { Surface } from '../components/ui/Surface'
import { Tooltip } from '../components/ui/Tooltip'

function SearchIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.6" />
      <path d="M14 14l4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Internal, dev-only visual verification surface for the Rased design
 * foundations. Not linked from product navigation. Mounted only when
 * `import.meta.env.DEV` is true — statically stripped from production
 * builds (see `main.tsx`).
 */
export function FoundationShowcase() {
  const [pressed, setPressed] = useState(false)

  return (
    <div
      dir="rtl"
      lang="ar"
      style={{
        minHeight: '100vh',
        background: 'var(--rased-bg-canvas)',
        color: 'var(--rased-text-primary)',
        padding: 'var(--rased-space-32)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--rased-space-32)',
        fontFamily: 'var(--rased-font-arabic)',
      }}
    >
      <header>
        <p className="rased-text-caption" style={{ color: 'var(--rased-accent-primary)' }}>
          Rased Foundations — dev only
        </p>
        <h1 className="rased-text-display">أسس التصميم — منصة راصد</h1>
        <p className="rased-text-body" style={{ color: 'var(--rased-text-secondary)', marginTop: 'var(--rased-space-8)' }}>
          Development-only verification surface. Not part of the product navigation.
        </p>
      </header>

      <Divider />

      <section>
        <SectionHeading eyebrow="Typography" title="التسلسل الطباعي" description="Arabic-first, one family, tabular numerals for metrics." />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--rased-space-12)', marginTop: 'var(--rased-space-16)' }}>
          <p className="rased-text-display">عنوان رئيسي — Display</p>
          <p className="rased-text-heading-1">عنوان صفحة — Heading 1</p>
          <p className="rased-text-heading-2">عنوان قسم — Heading 2</p>
          <p className="rased-text-title">عنوان بطاقة — Title</p>
          <p className="rased-text-body-lg">نص أساسي كبير — Body Large</p>
          <p className="rased-text-body">نص أساسي — Body، طريق الملك سلمان R008</p>
          <p className="rased-text-body-sm">نص صغير — Body Small</p>
          <p className="rased-text-label">تصنيف — Label</p>
          <p className="rased-text-caption">حاشية — Caption</p>
          <p className="rased-text-metric-lg">72</p>
          <p className="rased-text-metric-sm">18</p>
          <p className="rased-text-mono">R008 · P002 · 2026-07-15T00:00Z</p>
        </div>
      </section>

      <Divider />

      <section>
        <SectionHeading eyebrow="Buttons" title="الأزرار والحالات" />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--rased-space-12)', marginTop: 'var(--rased-space-16)' }}>
          <Button variant="primary">إجراء أساسي</Button>
          <Button variant="secondary">إجراء ثانوي</Button>
          <Button variant="ghost">إجراء شفاف</Button>
          <Button variant="danger">إجراء تحذيري</Button>
          <Button variant="primary" loading>
            جارٍ التنفيذ
          </Button>
          <Button variant="secondary" disabled>
            معطّل
          </Button>
          <Button variant="secondary" size="sm">
            صغير
          </Button>
          <Button variant="secondary" size="lg">
            كبير
          </Button>
          <Tooltip content="بحث في الطرق والمشاريع والمرافق">
            <IconButton icon={<SearchIcon />} aria-label="فتح البحث" pressed={pressed} onClick={() => setPressed((v) => !v)} />
          </Tooltip>
          <IconButton icon={<SearchIcon />} aria-label="بحث مصغّر" size="sm" />
        </div>
        <p className="rased-text-caption" style={{ color: 'var(--rased-text-muted)', marginTop: 'var(--rased-space-12)' }}>
          Tab to any control above to verify the focus-visible ring.
        </p>
      </section>

      <Divider />

      <section>
        <SectionHeading eyebrow="Badges & status" title="الشارات وحالات الطريق" />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--rased-space-12)', marginTop: 'var(--rased-space-16)' }}>
          <Badge variant="neutral">طريق</Badge>
          <Badge variant="accent">مختار</Badge>
          <Badge variant="project">مشروع</Badge>
          <StatusLabel status="stable">موثوقية مستقرة</StatusLabel>
          <StatusLabel status="review">يتطلب مراجعة</StatusLabel>
          <StatusLabel status="critical">حالة حرجة</StatusLabel>
          <StatusLabel status="info">معلومة</StatusLabel>
        </div>
      </section>

      <Divider />

      <section>
        <SectionHeading eyebrow="Metrics" title="المؤشرات" />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--rased-space-24)', marginTop: 'var(--rased-space-16)' }}>
          <MetricBlock label="موثوقية الطريق" value="72" hint="مستقرة نسبيًا — بلا إشارات حرجة" />
          <MetricBlock label="مستوى أثر المشروع" value="41" hint="أثر متوسط على الحركة" size="sm" />
          <MetricBlock label="فرص التنسيق" value="3" hint="فرص تنسيق مرتفعة مرتجعة" />
        </div>
      </section>

      <Divider />

      <section>
        <SectionHeading eyebrow="Surfaces" title="السطوح والتباعد" />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--rased-space-16)', marginTop: 'var(--rased-space-16)' }}>
          <Surface style={{ padding: 'var(--rased-space-16)', width: 200 }}>Default</Surface>
          <Surface variant="elevated" style={{ padding: 'var(--rased-space-16)', width: 200 }}>
            Elevated
          </Surface>
          <Surface variant="glass" style={{ padding: 'var(--rased-space-16)', width: 200 }}>
            Glass
          </Surface>
          <Surface variant="overlay" style={{ padding: 'var(--rased-space-16)', width: 200 }}>
            Overlay
          </Surface>
        </div>
      </section>

      <Divider />

      <section>
        <SectionHeading eyebrow="Loading & empty" title="حالات التحميل والحالة الفارغة" />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--rased-space-16)', marginTop: 'var(--rased-space-16)', alignItems: 'flex-start' }}>
          <Surface style={{ padding: 'var(--rased-space-16)', width: 240, display: 'flex', flexDirection: 'column', gap: 'var(--rased-space-8)' }}>
            <Skeleton variant="text" width="70%" />
            <Skeleton variant="text" width="90%" />
            <Skeleton variant="text" width="50%" />
          </Surface>
          <Surface style={{ width: 280 }}>
            <EmptyState
              title="لا توجد فرص تنسيق"
              description="لم تُرجع نتائج التنسيق أزواجًا تستحق العرض ضمن عوامل التصفية المحددة."
            />
          </Surface>
        </div>
      </section>
    </div>
  )
}

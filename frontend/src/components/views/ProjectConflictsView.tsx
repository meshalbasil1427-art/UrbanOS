import { useMemo, useState } from 'react'

import { ConflictOpportunityCard } from '../conflicts/ConflictOpportunityCard'
import { PROTOTYPE_DISCLAIMER_AR } from '../../lib/displayLabels'
import { buildConflictOpportunities } from '../../lib/conflictUtils'
import { useLazyUoiAll } from '../../hooks/useLazyUoiAll'
import type {
  ProjectGeoResponse,
  ProjectResponse,
  RoadAdjacencyResponse,
  RoadGeoResponse,
} from '../../types/api'

interface ProjectConflictsViewProps {
  geoProjects: ProjectGeoResponse[]
  geoRoads: RoadGeoResponse[]
  projectsById: Map<string, ProjectResponse>
  roadAdjacency: RoadAdjacencyResponse[]
}

type FilterMode = 'all' | 'strong' | 'high'

export function ProjectConflictsView({
  geoProjects,
  geoRoads,
  projectsById,
  roadAdjacency,
}: ProjectConflictsViewProps) {
  const [filter, setFilter] = useState<FilterMode>('all')
  const uoi = useLazyUoiAll(true)

  const { opportunities, sourceLabel, sourceMode } = useMemo(
    () =>
      buildConflictOpportunities({
        uoiAvailable: uoi.available,
        uoiPairs: uoi.pairs,
        geoProjects,
        geoRoads,
        projectsById,
        roadAdjacency,
      }),
    [uoi.available, uoi.pairs, geoProjects, geoRoads, projectsById, roadAdjacency],
  )

  const filtered = useMemo(() => {
    if (sourceMode !== 'uoi' || filter === 'all') return opportunities
    if (filter === 'strong') {
      return opportunities.filter(
        (item) =>
          (item.uoiScore ?? 0) >= 70 ||
          item.uoiBand === 'Strong' ||
          item.uoiBand === 'Critical',
      )
    }
    return opportunities.filter((item) => (item.uoiScore ?? 0) >= 50)
  }, [opportunities, sourceMode, filter])

  const strongCount =
    sourceMode === 'uoi'
      ? opportunities.filter((item) => (item.uoiScore ?? 0) >= 70).length
      : 0

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      <header className="rounded-2xl border border-[var(--border-warning)] bg-gradient-to-l from-[#a76812] via-[var(--border-default)] to-[var(--border-default)] p-6 md:p-8">
        <p className="text-sm font-semibold text-[#a76812]">الميزة الأساسية #1</p>
        <h1 className="mt-2 text-3xl font-bold text-[var(--text-primary)] md:text-4xl">
          فرص التنسيق بين المشاريع قبل التنفيذ
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[var(--text-secondary)]">
          إشارات لمراجعة التنسيق بين الجهات على نفس الممر أو ممرات متجاورة قبل التنفيذ.
          هذه إشارات للمراجعة وليست تعارضات مؤكدة ولا قرارًا تنفيذيًا نهائيًا.
        </p>
        {uoi.loading ? (
          <p className="mt-3 text-sm text-[var(--text-secondary)]">جارٍ تحليل بيانات التنسيق...</p>
        ) : null}
        {uoi.error ? (
          <p className="mt-3 text-sm text-[#a76812]">{uoi.error}</p>
        ) : null}
      </header>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-4">
          <p className="text-sm text-[var(--text-muted)]">مصدر العرض</p>
          <p className="mt-1 text-lg font-semibold text-[var(--text-primary)]">{sourceLabel}</p>
        </div>
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-4">
          <p className="text-sm text-[var(--text-muted)]">
            {sourceMode === 'uoi' ? 'زوجًا مرشحًا للفحص' : 'فرص للمراجعة'}
          </p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-[#a76812]">
            {sourceMode === 'uoi' ? opportunities.length : filtered.length}
          </p>
        </div>
        {sourceMode === 'uoi' ? (
          <div className="rounded-xl border border-[var(--border-warning)] bg-[var(--surface-warning)] p-4">
            <p className="text-sm text-[#a76812]">حالة عالية الأولوية للمراجعة (70 فأكثر)</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-[#a76812]">{strongCount}</p>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] p-4">
            <p className="text-sm text-[var(--text-muted)]">ملاحظة</p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
              بيانات التنسيق التفصيلية غير متاحة — العرض مبني على مطابقة أولية من بيانات المشاريع والطرق
              المحمّلة.
            </p>
          </div>
        )}
      </div>

      {sourceMode === 'uoi' ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              ['all', 'كل الفرص'],
              ['strong', 'تنسيق مرتفع (70 فأكثر)'],
              ['high', 'تنسيق متوسط فأعلى (50 فأكثر)'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilter(mode)}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                filter === mode
                  ? 'border-[var(--border-warning)] bg-[var(--surface-warning)] text-[#a76812]'
                  : 'border-[var(--border-default)] bg-[var(--surface-primary)] text-[var(--text-secondary)] hover:border-[var(--border-default)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-6 space-y-5">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--surface-primary)] px-6 py-12 text-center">
            <p className="text-lg font-semibold text-[var(--text-secondary)]">
              لا توجد فرص تنسيق ظاهرة في النموذج الحالي
            </p>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              {sourceMode === 'uoi'
                ? 'لم تُرجع نتائج التنسيق أزواجًا تستحق العرض ضمن عوامل التصفية المحددة.'
                : 'لم تُكتشف مطابقات أولية بين مشاريع على نفس الطريق أو طرق مجاورة بفترات متداخلة.'}
            </p>
          </div>
        ) : (
          filtered.map((opportunity) => (
            <ConflictOpportunityCard key={opportunity.id} opportunity={opportunity} />
          ))
        )}
      </div>

      <p className="mt-8 rounded-xl border border-[var(--border-default)] bg-[var(--surface-primary)] px-4 py-3 text-xs leading-relaxed text-[var(--text-muted)]">
        {PROTOTYPE_DISCLAIMER_AR} · هذه إشارات مرشحة للمراجعة والتنسيق بين الجهات ذات
        العلاقة، وليست تعارضات مؤكدة ولا قرارًا رسميًا بالدمج أو إعادة الجدولة.
      </p>
    </div>
  )
}

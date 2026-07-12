import { useMemo, useState } from 'react'

import { ConflictOpportunityCard } from '../conflicts/ConflictOpportunityCard'
import { PROTOTYPE_DISCLAIMER_AR } from '../../lib/displayLabels'
import { buildConflictOpportunities } from '../../lib/conflictUtils'
import type {
  ProjectGeoResponse,
  ProjectResponse,
  RoadAdjacencyResponse,
  RoadGeoResponse,
  UOIPairResult,
} from '../../types/api'

interface ProjectConflictsViewProps {
  geoProjects: ProjectGeoResponse[]
  geoRoads: RoadGeoResponse[]
  projectsById: Map<string, ProjectResponse>
  uoiPairs: UOIPairResult[]
  uoiAvailable: boolean
  roadAdjacency: RoadAdjacencyResponse[]
}

type FilterMode = 'all' | 'strong' | 'high'

export function ProjectConflictsView({
  geoProjects,
  geoRoads,
  projectsById,
  uoiPairs,
  uoiAvailable,
  roadAdjacency,
}: ProjectConflictsViewProps) {
  const [filter, setFilter] = useState<FilterMode>('all')

  const { opportunities, sourceLabel, sourceMode } = useMemo(
    () =>
      buildConflictOpportunities({
        uoiAvailable,
        uoiPairs,
        geoProjects,
        geoRoads,
        projectsById,
        roadAdjacency,
      }),
    [uoiAvailable, uoiPairs, geoProjects, geoRoads, projectsById, roadAdjacency],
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
      <header className="rounded-2xl border border-amber-700/40 bg-gradient-to-l from-amber-950/30 via-slate-900/80 to-slate-900/80 p-6 md:p-8">
        <p className="text-sm font-semibold text-amber-300">الميزة الأساسية #1</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-50 md:text-4xl">
          كشف تعارض المشاريع بين الجهات
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-300">
          تعارضات المشاريع — فرص تنسيق للمراجعة بين الجهات على نفس الممر أو ممرات
          متجاورة. هذه الشاشة تعرض إشارات للمراجعة وليست قرارًا تنفيذيًا نهائيًا.
        </p>
      </header>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <p className="text-sm text-slate-500">مصدر العرض</p>
          <p className="mt-1 text-lg font-semibold text-slate-100">{sourceLabel}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <p className="text-sm text-slate-500">فرص للمراجعة</p>
          <p className="mt-1 text-3xl font-bold tabular-nums text-amber-200">
            {filtered.length}
          </p>
        </div>
        {sourceMode === 'uoi' ? (
          <div className="rounded-xl border border-amber-800/40 bg-amber-950/20 p-4">
            <p className="text-sm text-amber-200/80">فرص UOI قوية (≥70)</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-amber-100">{strongCount}</p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="text-sm text-slate-500">ملاحظة</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">
              UOI غير متاح — العرض مبني على مطابقة أولية من بيانات المشاريع والطرق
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
              ['strong', 'UOI قوي (≥70)'],
              ['high', 'UOI متوسط فأعلى (≥50)'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilter(mode)}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                filter === mode
                  ? 'border-amber-500/60 bg-amber-950/30 text-amber-100'
                  : 'border-slate-700 bg-slate-900/50 text-slate-400 hover:border-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="mt-6 space-y-5">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/30 px-6 py-12 text-center">
            <p className="text-lg font-semibold text-slate-300">
              لا توجد فرص تنسيق ظاهرة في النموذج الحالي
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {sourceMode === 'uoi'
                ? 'لم تُرجع نتائج UOI أزواجًا تستحق العرض ضمن عوامل التصفية المحددة.'
                : 'لم تُكتشف مطابقات أولية بين مشاريع على نفس الطريق أو طرق مجاورة بفترات متداخلة.'}
            </p>
          </div>
        ) : (
          filtered.map((opportunity) => (
            <ConflictOpportunityCard key={opportunity.id} opportunity={opportunity} />
          ))
        )}
      </div>

      <p className="mt-8 rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-3 text-xs leading-relaxed text-slate-500">
        {PROTOTYPE_DISCLAIMER_AR} · العرض للمراجعة والتنسيق فقط — لا يُعد قرارًا
        رسميًا بالدمج أو إعادة الجدولة.
      </p>
    </div>
  )
}

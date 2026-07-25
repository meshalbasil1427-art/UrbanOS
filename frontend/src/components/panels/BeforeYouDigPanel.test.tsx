import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import {
  MAP_BEFORE_YOU_DIG_NEED_ROAD_AR,
  MAP_BEFORE_YOU_DIG_NEXT_AR,
  MAP_BEFORE_YOU_DIG_NEXT_HINT_AR,
  MAP_BEFORE_YOU_DIG_READ_ONLY_AR,
  unavailableLabel,
} from '../../lib/displayLabels'
import {
  facilities,
  facilityGeo,
  projectGeo,
  projects,
  roadDecision,
  roadGeo,
  uoiPair,
  uiiAll,
  uriAll,
} from '../../test/fixtures'
import { BeforeYouDigPanel } from './BeforeYouDigPanel'

const projectsById = new Map(projects.map((project) => [project.project_id, project]))
const uiiByProjectId = new Map(
  uiiAll.results.map((result) => [result.project_id, result]),
)
const emptyProjectsById = new Map()
const emptyUiiByProjectId = new Map()

function Harness({
  withRoad = true,
  withEvidence = true,
}: {
  withRoad?: boolean
  withEvidence?: boolean
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        افتح الملخص
      </button>
      <BeforeYouDigPanel
        open={open}
        onClose={() => setOpen(false)}
        selectedRoad={withRoad ? roadGeo : null}
        uri={withRoad && withEvidence ? uriAll.results[0] : null}
        roadDecision={withRoad && withEvidence ? roadDecision : null}
        relatedProjects={withRoad && withEvidence ? [projectGeo] : []}
        relatedFacilities={withRoad && withEvidence ? [facilityGeo] : []}
        strongOpportunities={withRoad && withEvidence ? [uoiPair] : []}
        projectsById={withRoad && withEvidence ? projectsById : emptyProjectsById}
        uiiByProjectId={
          withRoad && withEvidence ? uiiByProjectId : emptyUiiByProjectId
        }
        uoiLoading={false}
        uoiAvailable={withRoad && withEvidence}
        liveEvidence={{ status: 'idle', traffic: null, incidents: [], routes: [], error: null, refreshedAt: null }}
        onRefreshLiveEvidence={() => {}}
        impactZone={null}
        complaintCount={withRoad && withEvidence ? 1 : null}
        complaintsAvailable={withEvidence}
        publicCommunicationPriority={false}
      />
    </>
  )
}

describe('Before You Dig safety boundary', () => {
  it('is explicitly read-only and does not present proposed-project intake as available', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'افتح الملخص' }))

    expect(
      screen.getByRole('dialog', { name: 'تقييم ما قبل التنفيذ' }),
    ).toBeInTheDocument()
    expect(screen.getByText(MAP_BEFORE_YOU_DIG_READ_ONLY_AR)).toBeInTheDocument()
    expect(screen.getByText('موثوقية الطريق')).toBeInTheDocument()
    expect(screen.getByText('مستوى أثر المشروع')).toBeInTheDocument()
    expect(screen.getByText('فرصة التنسيق')).toBeInTheDocument()
    expect(screen.getByText('إشارات للمراجعة البلدية')).toBeInTheDocument()
    expect(screen.getByText('إجراءات المراجعة البلدية')).toBeInTheDocument()
    expect(screen.getByText('القرار البلدي المقترح')).toBeInTheDocument()
    expect(
      screen.getByText('يوصى بمراجعة التوقيت وخطة إدارة الحركة'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('التقييم يدعم القرار ولا يستبدله.'),
    ).toBeInTheDocument()
    expect(screen.getByText('سلسلة الأدلة والقرار')).toBeInTheDocument()
    expect(screen.getByText(/وتُعرض بيانات TomTom الحية بوصفها دليلًا مروريًا إضافيًا/)).toBeInTheDocument()
    const proposedProjectAction = screen.getByRole('button', {
      name: MAP_BEFORE_YOU_DIG_NEXT_AR,
    })
    expect(proposedProjectAction).toBeDisabled()
    expect(screen.getByText(MAP_BEFORE_YOU_DIG_NEXT_HINT_AR)).toBeInTheDocument()
    expect(screen.getByText(facilities[0].facility_name)).toBeInTheDocument()
    const decision = screen.getByText('القرار البلدي المقترح')
    const score = screen.getByText('موثوقية الطريق')
    expect(decision.compareDocumentPosition(score) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('moves focus into the modal and restores it after conventional close', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const launch = screen.getByRole('button', { name: 'افتح الملخص' })
    await user.click(launch)

    const close = screen.getByRole('button', {
      name: 'إغلاق تقييم ما قبل التنفيذ',
    })
    expect(close).toHaveFocus()
    await user.click(close)
    expect(launch).toHaveFocus()
  })

  it('supports Escape and safely explains the missing-road state', async () => {
    const user = userEvent.setup()
    render(<Harness withRoad={false} />)
    const launch = screen.getByRole('button', { name: 'افتح الملخص' })
    await user.click(launch)

    expect(screen.getByText(MAP_BEFORE_YOU_DIG_NEED_ROAD_AR)).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(launch).toHaveFocus()
  })

  it('retains selected-road context when analytical evidence is unavailable', async () => {
    const user = userEvent.setup()
    render(<Harness withEvidence={false} />)
    await user.click(screen.getByRole('button', { name: 'افتح الملخص' }))

    expect(screen.getByText('طريق الملك سلمان — القسم الشمالي')).toBeInTheDocument()
    expect(screen.getAllByText(unavailableLabel()).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/لا توجد/).length).toBeGreaterThan(0)
  })

  it('connects each explanation to the actual runtime score and to why it matters, without inventing a confidence figure', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'افتح الملخص' }))
    await user.click(
      screen.getByText('لماذا ظهرت هذه التوصية؟'),
    )

    // Road reliability: the live URI fixture score (48) drives both the
    // number shown and which explanation branch renders — not a literal.
    expect(
      screen.getByText(/موثوقية الطريق 48 من 100/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/تتطلب مراجعة بلدية لحالة الطريق قبل اعتماد أعمال جديدة عليه/),
    ).toBeInTheDocument()

    // Project impact: connects the live UII score to timing/traffic planning.
    expect(
      screen.getByText(/أعلى أثر مشروع 71 من 100/),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/زادت الحاجة لمراجعة توقيت التنفيذ وخطة إدارة الحركة/),
    ).toBeInTheDocument()

    // Coordination opportunity: connects the live UOI score to joint review.
    expect(screen.getByText(/فرصة تنسيق 79 من 100/)).toBeInTheDocument()
    expect(
      screen.getByText(/يوصى بمراجعة مشتركة للجدولين قبل الاعتماد/),
    ).toBeInTheDocument()

    // Related projects: connects the live count to execution pressure.
    expect(
      screen.getByText(/1 مشاريع قائمة على الطريق نفسه/),
    ).toBeInTheDocument()
    expect(screen.getByText(/يرفع ضغط التنفيذ/)).toBeInTheDocument()

    expect(screen.queryByText(/%[0-9]+ ثقة/)).not.toBeInTheDocument()
    expect(screen.queryByText(/نسبة الثقة/)).not.toBeInTheDocument()
  })

  it('only shows live-traffic explainability copy when TomTom evidence actually resolved', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'افتح الملخص' }))
    await user.click(
      screen.getByText('لماذا ظهرت هذه التوصية؟'),
    )

    expect(screen.queryByText('بيانات TomTom الحية')).not.toBeInTheDocument()
  })
})

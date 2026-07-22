import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { decisionFlagLabelAr } from '../../lib/decisionLabels'
import {
  formatProjectImpactAr,
  formatRoadReliabilityAr,
  RECOMMENDATION_REASONS_TITLE_AR,
  WHY_RECOMMENDATION_TITLE_AR,
} from '../../lib/mapCopy'
import {
  facilities,
  facilityGeo,
  projectDecision,
  projectGeo,
  projects,
  roadDecision,
  roadGeo,
  uiiAll,
  uoiPair,
  uriAll,
} from '../../test/fixtures'
import type { MapSelection } from '../../types/api'
import { DecisionDrawer } from './DecisionDrawer'

const baseProps = {
  uriByRoadId: new Map([['R001', uriAll.results[0]]]),
  uiiByProjectId: new Map(uiiAll.results.map((result) => [result.project_id, result])),
  projectsById: new Map(projects.map((project) => [project.project_id, project])),
  facilitiesById: new Map(facilities.map((facility) => [facility.facility_id, facility])),
  roadLookup: new Map([['R001', roadGeo]]),
  relatedProjects: [projectGeo],
  relatedFacilities: [facilityGeo],
  allProjects: [projectGeo],
  allFacilities: [facilityGeo],
  complaintsByRoadId: new Map<string, unknown[]>(),
  uoiPairs: [uoiPair],
  projectDecision,
  projectDecisionLoading: false,
  projectDecisionError: null,
  roadDecision,
  roadDecisionLoading: false,
  roadDecisionError: null,
  opportunities: [uoiPair],
  uoiLoading: false,
  liveEvidence: { status: 'idle' as const, traffic: null, incidents: [], routes: [], error: null, refreshedAt: null },
  onRefreshLiveEvidence: vi.fn(),
  impactZone: null,
  impactZoneVisible: false,
  onImpactZoneToggle: vi.fn(),
  onResidentCommunication: vi.fn(),
  onBeforeYouDig: vi.fn(),
  onClose: vi.fn(),
  onSelectProject: vi.fn(),
  onSelectCoordination: vi.fn(),
}

function renderDrawer(selection: MapSelection, overrides = {}) {
  return render(
    <DecisionDrawer {...baseProps} {...overrides} selection={selection} />,
  )
}

describe('DecisionDrawer evidence states', () => {
  it('documents the current non-modal focus limitation without stealing focus', () => {
    const { rerender } = render(<button type="button">فتح التفاصيل</button>)
    const trigger = screen.getByRole('button', { name: 'فتح التفاصيل' })
    trigger.focus()

    rerender(
      <>
        <button type="button">فتح التفاصيل</button>
        <DecisionDrawer
          {...baseProps}
          selection={{ type: 'road', road: roadGeo }}
        />
      </>,
    )

    expect(screen.getByRole('button', { name: 'فتح التفاصيل' })).toHaveFocus()
    expect(screen.getByRole('complementary')).toBeInTheDocument()
  })

  it('distinguishes road score, recommendation flag, and related evidence', () => {
    renderDrawer({ type: 'road', road: roadGeo })

    expect(screen.getByRole('complementary')).toHaveAccessibleName(
      'تفاصيل الحالة المختارة',
    )
    expect(screen.getByText(formatRoadReliabilityAr(48))).toBeInTheDocument()
    expect(screen.getByText(WHY_RECOMMENDATION_TITLE_AR)).toBeInTheDocument()
    expect(
      screen.getByText(decisionFlagLabelAr('MonitoringPriorityFlag')),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/\(1\)/)).toHaveLength(2)
  })

  it('distinguishes project impact, recommendation flag, and coordination evidence', () => {
    renderDrawer({ type: 'project', project: projectGeo })

    expect(screen.getByText(formatProjectImpactAr(71))).toBeInTheDocument()
    expect(screen.getByText(RECOMMENDATION_REASONS_TITLE_AR)).toBeInTheDocument()
    expect(
      screen.getAllByText(decisionFlagLabelAr('TrafficManagementReviewFlag')),
    ).toHaveLength(2)
    expect(screen.getByText(/79 من 100/)).toBeInTheDocument()
  })

  it('opens a real coordination pair through the provided URL-navigation seam', async () => {
    const user = userEvent.setup()
    const onSelectCoordination = vi.fn()
    renderDrawer(
      { type: 'project', project: projectGeo },
      { onSelectCoordination },
    )
    await user.click(screen.getByRole('button', { name: /عرض فرصة التنسيق بين/ }))
    expect(onSelectCoordination).toHaveBeenCalledWith(uoiPair)
  })

  it('keeps entity context visible when decision reasons are unavailable', () => {
    renderDrawer(
      { type: 'road', road: roadGeo },
      { roadDecision: null, roadDecisionError: 'unavailable' },
    )

    expect(screen.getByText(formatRoadReliabilityAr(48))).toBeInTheDocument()
    expect(
      screen.getByText(
        'أسباب التوصية غير متوفرة حاليًا. التفاصيل الأساسية متاحة.',
      ),
    ).toBeInTheDocument()
  })

  it('supports conventional close-button and Escape interactions', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    renderDrawer({ type: 'road', road: roadGeo }, { onClose })

    await user.click(
      screen.getByRole('button', { name: 'إغلاق تفاصيل الحالة المختارة' }),
    )
    expect(onClose).toHaveBeenCalledTimes(1)

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import {
  MAP_BEFORE_YOU_DIG_CTA_AR,
  MAP_BEFORE_YOU_DIG_NEED_ROAD_AR,
  MAP_BEFORE_YOU_DIG_NEXT_AR,
  MAP_BEFORE_YOU_DIG_NEXT_HINT_AR,
  MAP_BEFORE_YOU_DIG_READ_ONLY_AR,
} from '../../lib/displayLabels'
import {
  formatRoadReliabilityCompactAr,
} from '../../lib/mapCopy'
import {
  facilities,
  facilityGeo,
  projectGeo,
  projects,
  roadDecision,
  roadGeo,
  uoiPair,
  uriAll,
} from '../../test/fixtures'
import { BeforeYouDigPanel } from './BeforeYouDigPanel'

const projectsById = new Map(projects.map((project) => [project.project_id, project]))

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
        projectsById={withRoad && withEvidence ? projectsById : new Map()}
        uoiLoading={false}
        uoiAvailable={withRoad && withEvidence}
      />
    </>
  )
}

describe('Before You Dig safety boundary', () => {
  it('is explicitly read-only and does not present proposed-project intake as available', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'افتح الملخص' }))

    expect(screen.getByRole('dialog', { name: MAP_BEFORE_YOU_DIG_CTA_AR })).toBeInTheDocument()
    expect(screen.getByText(MAP_BEFORE_YOU_DIG_READ_ONLY_AR)).toBeInTheDocument()
    const proposedProjectAction = screen.getByRole('button', {
      name: MAP_BEFORE_YOU_DIG_NEXT_AR,
    })
    expect(proposedProjectAction).toBeDisabled()
    expect(screen.getByText(MAP_BEFORE_YOU_DIG_NEXT_HINT_AR)).toBeInTheDocument()
    expect(screen.getByText(facilities[0].facility_name)).toBeInTheDocument()
  })

  it('moves focus into the modal and restores it after conventional close', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const launch = screen.getByRole('button', { name: 'افتح الملخص' })
    await user.click(launch)

    const close = screen.getByRole('button', { name: 'إغلاق' })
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
    expect(
      screen.getByText(formatRoadReliabilityCompactAr(undefined)),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/لا توجد/).length).toBeGreaterThan(0)
  })
})

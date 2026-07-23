import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { projectGeo, roadGeo, uriAll } from '../../test/fixtures'
import { StageOverviewView } from './StageOverviewView'

const priorityRoad = {
  ...roadGeo,
  road_id: 'R003',
  road_name: 'Abu Bakr Al Siddiq Road',
  district: 'Al Sahafa',
}
const priorityProjects = ['P007', 'P008', 'P009'].map((projectId) => ({
  ...projectGeo,
  project_id: projectId,
  road_id: priorityRoad.road_id,
}))
const uriByRoadId = new Map([
  [
    priorityRoad.road_id,
    {
      ...uriAll.results[0],
      road_id: priorityRoad.road_id,
      road_node_id: `road:${priorityRoad.road_id}`,
      final_score: 55,
    },
  ],
])

describe('StageOverviewView operational hierarchy', () => {
  it('leads with the verified R003 priority and opens its canonical map case', async () => {
    const user = userEvent.setup()
    const onOpenPriorityRoad = vi.fn()

    render(
      <StageOverviewView
        apiConnected
        counts={{ roads: 5, projects: 12, facilities: 8, districts: 4 }}
        roads={[roadGeo, priorityRoad]}
        projects={priorityProjects}
        uriByRoadId={uriByRoadId}
        uiiByProjectId={new Map()}
        onNavigate={vi.fn()}
        onOpenMap={vi.fn()}
        onOpenPriorityRoad={onOpenPriorityRoad}
        onOpenProject={vi.fn()}
        onOpenCoordination={vi.fn()}
      />,
    )

    expect(screen.getByText('ما يتطلب الانتباه الآن')).toBeInTheDocument()
    expect(screen.getByText('طريق أبي بكر الصديق')).toBeInTheDocument()
    expect(screen.getByText('حي الصحافة · R003')).toBeInTheDocument()
    expect(screen.getByText('55')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'افتح حالة R003 على الخريطة' }),
    )
    expect(onOpenPriorityRoad).toHaveBeenCalledWith('R003')
  })

  it('keeps secondary review paths compact and navigable', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()

    render(
      <StageOverviewView
        apiConnected
        counts={null}
        roads={[priorityRoad]}
        projects={priorityProjects}
        uriByRoadId={uriByRoadId}
        uiiByProjectId={new Map()}
        onNavigate={onNavigate}
        onOpenMap={vi.fn()}
        onOpenPriorityRoad={vi.fn()}
        onOpenProject={vi.fn()}
        onOpenCoordination={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: /فرص التنسيق/ }))
    expect(onNavigate).toHaveBeenCalledWith('conflicts')

    await user.click(screen.getByRole('button', { name: /فتح الخريطة الكاملة/ }))
    expect(onNavigate).toHaveBeenCalledWith('map')
  })

  it('keeps the overview truthful and safe when optional road evidence is absent', () => {
    render(
      <StageOverviewView
        apiConnected={false}
        counts={null}
        roads={[]}
        projects={[]}
        uriByRoadId={new Map()}
        uiiByProjectId={new Map()}
        onNavigate={vi.fn()}
        onOpenMap={vi.fn()}
        onOpenPriorityRoad={vi.fn()}
        onOpenProject={vi.fn()}
        onOpenCoordination={vi.fn()}
      />,
    )

    expect(screen.getByText('لا تتوفر حالة طريق قابلة للمراجعة حاليًا.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'افتح حالة الطريق على الخريطة' })).toBeDisabled()
    expect(screen.getByText('غير متوفر')).toBeInTheDocument()
  })
})

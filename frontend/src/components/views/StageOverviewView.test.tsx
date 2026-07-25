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

describe('StageOverviewView documented-cases availability truth', () => {
  const extendedRoads = [
    { ...roadGeo, road_id: 'R003' },
    { ...roadGeo, road_id: 'R013' },
  ]
  const extendedProjects = [
    { ...projectGeo, project_id: 'P007', road_id: 'R003' },
    { ...projectGeo, project_id: 'P008', road_id: 'R003' },
    { ...projectGeo, project_id: 'P031', road_id: 'R013' },
  ]

  it('does not render P031 or R013 as disabled documented cards under baseline', () => {
    render(
      <StageOverviewView
        apiConnected
        counts={{ roads: 12, projects: 30, facilities: 20, districts: 8 }}
        roads={[{ ...roadGeo, road_id: 'R003' }]}
        projects={[
          { ...projectGeo, project_id: 'P007', road_id: 'R003' },
          { ...projectGeo, project_id: 'P008', road_id: 'R003' },
        ]}
        uriByRoadId={new Map()}
        uiiByProjectId={new Map()}
        onNavigate={vi.fn()}
        onOpenMap={vi.fn()}
        onOpenPriorityRoad={vi.fn()}
        onOpenProject={vi.fn()}
        onOpenCoordination={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: /مراجعة طريق · R003/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /فرصة تنسيق · P007 \+ P008/ })).toBeInTheDocument()
    expect(screen.queryByText(/أثر مشروع · P031/)).not.toBeInTheDocument()
    expect(screen.queryByText(/ما قبل التنفيذ · R013/)).not.toBeInTheDocument()
  })

  it('renders all four documented cases under extended_demo and opens them', async () => {
    const user = userEvent.setup()
    const onOpenPriorityRoad = vi.fn()
    const onOpenCoordination = vi.fn()
    const onOpenProject = vi.fn()

    render(
      <StageOverviewView
        apiConnected
        counts={{ roads: 20, projects: 55, facilities: 36, districts: 12 }}
        roads={extendedRoads}
        projects={extendedProjects}
        uriByRoadId={new Map()}
        uiiByProjectId={new Map()}
        onNavigate={vi.fn()}
        onOpenMap={vi.fn()}
        onOpenPriorityRoad={onOpenPriorityRoad}
        onOpenProject={onOpenProject}
        onOpenCoordination={onOpenCoordination}
      />,
    )

    expect(screen.getByRole('button', { name: /مراجعة طريق · R003/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /فرصة تنسيق · P007 \+ P008/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /أثر مشروع · P031/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ما قبل التنفيذ · R013/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /أثر مشروع · P031/ }))
    expect(onOpenProject).toHaveBeenCalledWith('P031')

    await user.click(screen.getByRole('button', { name: /ما قبل التنفيذ · R013/ }))
    expect(onOpenPriorityRoad).toHaveBeenCalledWith('R013')

    await user.click(screen.getByRole('button', { name: /فرصة تنسيق · P007 \+ P008/ }))
    expect(onOpenCoordination).toHaveBeenCalledWith('P007', 'P008')
  })
})

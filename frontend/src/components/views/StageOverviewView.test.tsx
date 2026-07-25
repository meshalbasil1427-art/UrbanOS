import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { projectGeo, roadGeo, uriAll } from '../../test/fixtures'
import { StageOverviewView } from './StageOverviewView'

const priorityRoad = {
  ...roadGeo,
  road_id: 'R001',
  road_name: 'King Khalid Road',
  district: 'Hittin',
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
  it('leads with the verified R001 priority and opens its canonical map case', async () => {
    const user = userEvent.setup()
    const onOpenPriorityRoad = vi.fn()

    render(
      <StageOverviewView
        apiConnected
        counts={{ roads: 5, projects: 12, facilities: 8, districts: 4 }}
        roads={[{ ...roadGeo, road_id: 'R002' }, priorityRoad]}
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
    expect(screen.getByRole('heading', { level: 2, name: 'طريق الملك خالد' })).toBeInTheDocument()
    expect(screen.getByText('حي حطين · R001')).toBeInTheDocument()
    expect(screen.getByText('55')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'افتح حالة R001 على الخريطة' }),
    )
    expect(onOpenPriorityRoad).toHaveBeenCalledWith('R001')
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
  const fullRoads = [{ ...roadGeo, road_id: 'R001' }]
  const fullProjects = [
    { ...projectGeo, project_id: 'P001', road_id: 'R001' },
    { ...projectGeo, project_id: 'P002', road_id: 'R001' },
  ]

  it('does not render the coordination or project-impact cards when P001/P002 are absent', () => {
    render(
      <StageOverviewView
        apiConnected
        counts={{ roads: 12, projects: 30, facilities: 20, districts: 8 }}
        roads={fullRoads}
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

    expect(screen.getByRole('button', { name: /مراجعة طريق · R001/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ما قبل التنفيذ · R001/ })).toBeInTheDocument()
    expect(screen.queryByText(/فرصة تنسيق · P001 \+ P002/)).not.toBeInTheDocument()
    expect(screen.queryByText(/أثر مشروع · P002/)).not.toBeInTheDocument()
  })

  it('renders all four documented cases when R001/P001/P002 are available and opens them', async () => {
    const user = userEvent.setup()
    const onOpenPriorityRoad = vi.fn()
    const onOpenCoordination = vi.fn()
    const onOpenProject = vi.fn()

    render(
      <StageOverviewView
        apiConnected
        counts={{ roads: 12, projects: 30, facilities: 20, districts: 8 }}
        roads={fullRoads}
        projects={fullProjects}
        uriByRoadId={new Map()}
        uiiByProjectId={new Map()}
        onNavigate={vi.fn()}
        onOpenMap={vi.fn()}
        onOpenPriorityRoad={onOpenPriorityRoad}
        onOpenProject={onOpenProject}
        onOpenCoordination={onOpenCoordination}
      />,
    )

    expect(screen.getByRole('button', { name: /مراجعة طريق · R001/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /فرصة تنسيق · P001 \+ P002/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /أثر مشروع · P002/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ما قبل التنفيذ · R001/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /أثر مشروع · P002/ }))
    expect(onOpenProject).toHaveBeenCalledWith('P002')

    await user.click(screen.getByRole('button', { name: /ما قبل التنفيذ · R001/ }))
    expect(onOpenPriorityRoad).toHaveBeenCalledWith('R001')

    await user.click(screen.getByRole('button', { name: /فرصة تنسيق · P001 \+ P002/ }))
    expect(onOpenCoordination).toHaveBeenCalledWith('P001', 'P002')
  })
})

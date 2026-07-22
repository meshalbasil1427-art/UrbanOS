import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import {
  districtGeo,
  facilityGeo,
  filteredProjectGeo,
  projectGeo,
  roadGeo,
  uiiAll,
  uriAll,
} from '../../test/fixtures'
import { SchematicMap } from './SchematicMap'

const visibility = { roads: true, projects: true, facilities: true, districts: true }

function renderMap(overrides = {}) {
  const props = {
    roads: [roadGeo],
    projects: [projectGeo, filteredProjectGeo],
    facilities: [facilityGeo],
    districts: [districtGeo],
    uriByRoadId: new Map([[roadGeo.road_id, uriAll.results[0]]]),
    uiiByProjectId: new Map(uiiAll.results.map((result) => [result.project_id, result])),
    visibility,
    selection: null,
    focusRoadId: null,
    coordinationContext: null,
    relatedProjects: [],
    relatedFacilities: [],
    onRoadSelect: vi.fn(),
    onProjectSelect: vi.fn(),
    onFacilitySelect: vi.fn(),
    onDistrictSelect: vi.fn(),
    ...overrides,
  }
  return { ...render(<SchematicMap {...props} />), props }
}

describe('SchematicMap decision modes', () => {
  it('leads with priority roads in overview and supports keyboard selection', async () => {
    const user = userEvent.setup()
    const { props } = renderMap()
    expect(screen.getByText('نظرة تشغيلية')).toBeInTheDocument()
    expect(screen.getByText('طريق الملك سلمان — القسم الشمالي')).toBeInTheDocument()
    const road = screen.getByRole('button', { name: /فتح طريق الملك سلمان/ })
    road.focus()
    await user.keyboard('{Enter}')
    expect(props.onRoadSelect).toHaveBeenCalledWith(roadGeo)
  })

  it('renders both projects and their relationship for a URL-resolved coordination case', () => {
    renderMap({
      coordinationContext: {
        projects: [projectGeo, filteredProjectGeo],
        labels: ['توسعة الطريق', 'تمديد الألياف'],
        score: 79,
        band: 'High',
      },
    })
    expect(screen.getByText('فرصة تنسيق')).toBeInTheDocument()
    expect(screen.getByText(/فرصة تنسيق عالية/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'فتح توسعة الطريق' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'فتح تمديد الألياف' })).toBeInTheDocument()
  })
})

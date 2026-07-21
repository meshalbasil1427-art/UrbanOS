import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import {
  facilityGeo,
  projectGeo,
  roadGeo,
} from '../../test/fixtures'
import { CockpitEntityList } from './CockpitEntityList'

describe('CockpitEntityList', () => {
  it('bounds default results and supports deterministic filtering', () => {
    const roads = Array.from({ length: 12 }, (_, index) => ({
      ...roadGeo,
      road_id: `R${String(index + 1).padStart(3, '0')}`,
      road_name: `Road ${index + 1}`,
    }))
    const projects = Array.from({ length: 12 }, (_, index) => ({
      ...projectGeo,
      project_id: `P${String(index + 1).padStart(3, '0')}`,
    }))
    const facilities = Array.from({ length: 12 }, (_, index) => ({
      ...facilityGeo,
      facility_id: `F${String(index + 1).padStart(3, '0')}`,
      facility_name: `مرفق ${index + 1}`,
    }))
    const props = {
      roads,
      projects,
      facilities,
      district: '',
      selection: null,
      onRoadSelect: vi.fn(),
      onProjectSelect: vi.fn(),
      onFacilitySelect: vi.fn(),
    }
    const { rerender } = render(<CockpitEntityList {...props} query="" />)

    expect(
      within(screen.getByLabelText('نتائج الكيانات')).getAllByRole('button'),
    ).toHaveLength(24)

    rerender(<CockpitEntityList {...props} query="R011" />)
    expect(
      within(screen.getByLabelText('نتائج الكيانات')).getAllByRole('button'),
    ).toHaveLength(1)
    expect(screen.getByRole('button', { name: /R011/ })).toBeVisible()
  })

  it('selects a facility with native keyboard activation', async () => {
    const user = userEvent.setup()
    const onFacilitySelect = vi.fn()
    render(
      <CockpitEntityList
        roads={[roadGeo]}
        projects={[projectGeo]}
        facilities={[facilityGeo]}
        query=""
        district=""
        selection={null}
        onRoadSelect={vi.fn()}
        onProjectSelect={vi.fn()}
        onFacilitySelect={onFacilitySelect}
      />,
    )

    const facilityButton = screen.getByRole('button', { name: /F001/ })
    facilityButton.focus()
    await user.keyboard('{Enter}')

    expect(onFacilitySelect).toHaveBeenCalledWith(facilityGeo)
  })
})

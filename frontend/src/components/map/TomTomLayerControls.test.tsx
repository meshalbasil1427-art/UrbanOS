import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { TomTomLayerControls } from './TomTomLayerControls'
import type { TomTomVisualLayerState } from '../../types/mapDecision'

const layers: TomTomVisualLayerState = {
  traffic: true,
  incidents: false,
  allProjects: false,
  facilities: false,
  allRoads: false,
  coordination: false,
  impactZone: false,
}

describe('traffic-layer failure messaging', () => {
  it('shows the truthful base-map-continues warning when the traffic tile layer fails', () => {
    render(
      <TomTomLayerControls
        layers={layers}
        trafficError
        impactZoneAvailable={false}
        onToggle={vi.fn()}
      />,
    )
    expect(
      screen.getByRole('status'),
    ).toHaveTextContent('تعذر تحميل طبقة الحركة؛ الخريطة الأساسية مستمرة.')
  })

  it('does not show a failure warning, and does not claim live traffic loaded, while the layer is healthy', () => {
    render(
      <TomTomLayerControls
        layers={layers}
        trafficError={false}
        impactZoneAvailable={false}
        onToggle={vi.fn()}
      />,
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByText(/بيانات حية/)).not.toBeInTheDocument()
  })
})

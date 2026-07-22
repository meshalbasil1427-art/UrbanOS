import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { projectGeo, projects, roadGeo } from '../../test/fixtures'
import { ResidentCommunicationPanel } from './ResidentCommunicationPanel'

const decision = {
  project_id: projectGeo.project_id,
  flags: [{ flag_type: 'PublicCommunicationPriorityFlag', triggered: true, explanation: 'supported', source_index: 'UII', source_value: 70, threshold_used: 70, supporting_evidence: {} }],
  primary_flag: 'PublicCommunicationPriorityFlag',
  uii_score: 70,
  uii_band: 'Severe',
  affected_roads_summary: [roadGeo.road_id],
  explanation_notes: [],
  calculated_at: '2026-07-23T00:00:00Z',
}

describe('resident communication prototype', () => {
  it('uses real project fields and keeps delivery unavailable', () => {
    render(<ResidentCommunicationPanel open project={projectGeo} operational={projects[0]} road={roadGeo} decision={decision} impactZone={null} facilities={[]} onClose={vi.fn()} onShowImpactZone={vi.fn()} />)
    expect(screen.getByText('يوصى بإشعار السكان قبل التنفيذ')).toBeInTheDocument()
    expect(screen.getByText(/توسعة الطريق/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /إرسال الإشعار/ })).toBeDisabled()
    expect(screen.queryByText(/undefined/i)).not.toBeInTheDocument()
  })

  it('labels National Address as a future integration', () => {
    render(<ResidentCommunicationPanel open project={projectGeo} operational={projects[0]} road={roadGeo} decision={decision} impactZone={null} facilities={[]} onClose={vi.fn()} onShowImpactZone={vi.fn()} />)
    expect(screen.getByText('التكامل المستقبلي مع العنوان الوطني')).toBeInTheDocument()
    expect(screen.getByText('يتطلب تكاملًا مستقبليًا')).toBeInTheDocument()
  })
})

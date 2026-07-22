import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { LiveTrafficEvidence } from './LiveTrafficEvidence'
import type { TomTomEvidenceState } from '../../types/tomTom'

const evidence: TomTomEvidenceState = {
  status: 'fresh',
  traffic: {
    currentSpeedKph: 41,
    freeFlowSpeedKph: 62,
    currentTravelTimeSeconds: 180,
    freeFlowTravelTimeSeconds: 120,
    delaySeconds: 60,
    delayPercent: 50,
    confidence: 0.9,
    roadClosure: false,
    functionalRoadClass: 'FRC2',
    observedAt: '2026-07-23T00:00:00.000Z',
    source: 'TomTom Traffic Flow Segment Data v4',
    coordinate: { lat: 24.8, lng: 46.6 },
  },
  incidents: [],
  routes: [],
  error: null,
  refreshedAt: '2026-07-23T00:00:00.000Z',
}

describe('live TomTom evidence boundary', () => {
  it('labels live traffic as additional evidence and reports an honest empty incident state', () => {
    render(<LiveTrafficEvidence evidence={evidence} onRefresh={() => {}} />)
    expect(screen.getByText('دليل إضافي من TomTom · حي')).toBeInTheDocument()
    expect(screen.getByText('لا توجد حوادث أو إغلاقات حالية ضمن النطاق القريب من الطريق المحدد.')).toBeInTheDocument()
    expect(screen.getByText('بدائل مرورية للمقارنة، وليست تحويلات معتمدة.')).toBeInTheDocument()
  })

  it('marks cached evidence as needing refresh', () => {
    render(<LiveTrafficEvidence evidence={{ ...evidence, status: 'stale' }} onRefresh={() => {}} compact />)
    expect(screen.getByText('دليل إضافي من TomTom · يحتاج تحديثًا')).toBeInTheDocument()
  })
})

import { useCallback, useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  complaints,
  facilities,
  facilityGeo,
  geoOverview,
  projectDecision,
  projects,
  roadDecision,
  uiiAll,
  uoiPair,
  uriAll,
} from '../../test/fixtures'
import type {
  DistrictGeoResponse,
  FacilityGeoResponse,
  MapSelection,
  ProjectGeoResponse,
  RoadGeoResponse,
} from '../../types/api'
import { useLazyProjectDecision } from '../../hooks/useLazyProjectDecision'
import { useLazyRoadDecision } from '../../hooks/useLazyRoadDecision'
import { useLazyUoiAll } from '../../hooks/useLazyUoiAll'
import { useLazyUoiCandidates } from '../../hooks/useLazyUoiCandidates'
import { DEFAULT_LAYER_VISIBILITY } from '../../lib/cockpitViewState'
import { emptyProjectFilters } from '../ui/ProjectFilters'
import { MapEvidenceView } from './MapEvidenceView'

vi.mock('../map/MapView', () => ({
  MapView: (props: {
    roads: RoadGeoResponse[]
    projects: ProjectGeoResponse[]
    facilities: FacilityGeoResponse[]
    districts: DistrictGeoResponse[]
    onRoadSelect: (road: RoadGeoResponse) => void
    onProjectSelect: (project: ProjectGeoResponse) => void
    onFacilitySelect: (facility: FacilityGeoResponse) => void
    onDistrictSelect: (district: DistrictGeoResponse) => void
  }) => (
    <div aria-label="بديل الخريطة للاختبار">
      {props.roads[0] ? (
        <button onClick={() => props.onRoadSelect(props.roads[0]!)}>
          اختبار اختيار الطريق
        </button>
      ) : null}
      {props.projects.map((project) => (
        <button
          key={project.project_id}
          onClick={() => props.onProjectSelect(project)}
        >
          اختبار اختيار المشروع {project.project_id}
        </button>
      ))}
      {props.facilities[0] ? (
        <button onClick={() => props.onFacilitySelect(props.facilities[0]!)}>
          اختبار اختيار المرفق
        </button>
      ) : null}
      {props.districts[0] ? (
        <button onClick={() => props.onDistrictSelect(props.districts[0]!)}>
          اختبار اختيار الحي
        </button>
      ) : null}
    </div>
  ),
}))

vi.mock('../../hooks/useLazyProjectDecision', () => ({
  useLazyProjectDecision: vi.fn(),
}))

vi.mock('../../hooks/useLazyRoadDecision', () => ({
  useLazyRoadDecision: vi.fn(),
}))

vi.mock('../../hooks/useLazyUoiAll', () => ({
  useLazyUoiAll: vi.fn(),
}))

vi.mock('../../hooks/useLazyUoiCandidates', () => ({
  STRONG_BANDS: new Set(['Strong', 'Critical']),
  useLazyUoiCandidates: vi.fn(),
}))

beforeEach(() => {
  vi.mocked(useLazyProjectDecision).mockReturnValue({
    decision: projectDecision,
    loading: false,
    error: null,
  })
  vi.mocked(useLazyRoadDecision).mockReturnValue({
    decision: roadDecision,
    loading: false,
    error: null,
  })
  vi.mocked(useLazyUoiAll).mockReturnValue({
    pairs: [uoiPair],
    available: true,
    loading: false,
    error: null,
  })
  vi.mocked(useLazyUoiCandidates).mockReturnValue({
    pairs: [uoiPair],
    strongPairs: [uoiPair],
    loading: false,
    error: null,
    available: true,
  })
})

function MapEvidenceHarness({
  scoresAvailable,
  onClearSelection,
  runtimeDataProfile = null,
}: {
  scoresAvailable: boolean
  onClearSelection: () => void
  runtimeDataProfile?: 'baseline' | 'extended_demo' | null
}) {
  const [selection, setSelection] = useState<MapSelection | null>(null)
  const [visibility, setVisibility] = useState(DEFAULT_LAYER_VISIBILITY)
  const [filters, setFilters] = useState(emptyProjectFilters)
  const [query, setQuery] = useState('')
  const [districtFilter, setDistrictFilter] = useState('')
  const [evidenceTab, setEvidenceTab] = useState<
    'summary' | 'evidence' | 'relationships' | 'history' | 'methodology'
  >('summary')
  const uriByRoadId = !scoresAvailable
    ? new Map()
    : new Map(uriAll.results.map((item) => [item.road_id, item]))
  const uiiByProjectId = !scoresAvailable
    ? new Map()
    : new Map(uiiAll.results.map((item) => [item.project_id, item]))

  const clearSelection = useCallback(() => {
    onClearSelection()
    setSelection(null)
  }, [onClearSelection])

  return (
    <MapEvidenceView
      roads={geoOverview.roads}
      projects={geoOverview.projects}
      facilities={geoOverview.facilities}
      districts={geoOverview.districts}
      uriByRoadId={uriByRoadId}
      uiiByProjectId={uiiByProjectId}
      projectsById={new Map(projects.map((item) => [item.project_id, item]))}
      facilitiesById={new Map(facilities.map((item) => [item.facility_id, item]))}
      complaintsByRoadId={new Map([['R001', complaints]])}
      complaintsAvailable
      selection={selection}
      cockpitCase={{ status: 'neutral' }}
      visibility={visibility}
      filters={filters}
      query={query}
      districtFilter={districtFilter}
      evidenceTab={evidenceTab}
      projectDecision={vi.mocked(useLazyProjectDecision)('P010')}
      roadDecision={vi.mocked(useLazyRoadDecision)('R001')}
      uoiAll={vi.mocked(useLazyUoiAll)(true)}
      spatialLoading={false}
      spatialError={null}
      onRoadSelect={(road) => setSelection({ type: 'road', road })}
      onProjectSelect={(project) => setSelection({ type: 'project', project })}
      onCoordinationSelect={vi.fn()}
      onFacilitySelect={(facility) => setSelection({ type: 'facility', facility })}
      onDistrictSelect={(district) => setSelection({ type: 'district', district })}
      onClearSelection={clearSelection}
      onVisibilityChange={setVisibility}
      onFiltersChange={setFilters}
      onQueryChange={setQuery}
      onDistrictFilterChange={setDistrictFilter}
      judgeMode={false}
      onJudgeModeToggle={vi.fn()}
      runtimeDataProfile={runtimeDataProfile}
      onEvidenceTabChange={setEvidenceTab}
      onSearchReset={() => {
        setQuery('')
        setDistrictFilter('')
      }}
      onResetView={() => {
        clearSelection()
        setFilters(emptyProjectFilters())
        setQuery('')
        setDistrictFilter('')
        setEvidenceTab('summary')
      }}
      onNavigate={vi.fn()}
    />
  )
}

function renderMapEvidence(options: { scoresAvailable?: boolean } = {}) {
  const onClearSelection = vi.fn()
  render(
    <MapEvidenceHarness
      scoresAvailable={options.scoresAvailable !== false}
      onClearSelection={onClearSelection}
    />,
  )

  return { onClearSelection }
}

describe('current map entity selection', () => {
  it('opens Arabic road evidence and clears back to neutral state', async () => {
    const user = userEvent.setup()
    renderMapEvidence()

    expect(screen.getByText('القرار يبدأ من الطريق')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'اختبار اختيار الطريق' }))

    expect(
      screen.getByRole('heading', {
        name: 'طريق الملك سلمان — القسم الشمالي',
      }),
    ).toBeVisible()
    expect(screen.getByText(/موثوقية الطريق: 48 من 100/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'R001' })).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'إغلاق تفاصيل الحالة المختارة' }),
    )
    expect(screen.getByText('القرار يبدأ من الطريق')).toBeInTheDocument()
  })

  it('opens project evidence from the focused map seam', async () => {
    const user = userEvent.setup()
    renderMapEvidence()

    await user.click(
      screen.getByRole('button', { name: 'اختبار اختيار المشروع P010' }),
    )
    expect(screen.getByRole('heading', { name: 'توسعة الطريق' })).toBeVisible()
    expect(screen.getByText(/مستوى أثر المشروع: 71 من 100/)).toBeInTheDocument()
    expect(screen.getAllByText('يتطلب مراجعة مرورية').length).toBeGreaterThan(0)
  })

  it('shows available facility context without using the raw ID as its title', async () => {
    const user = userEvent.setup()
    renderMapEvidence()

    await user.click(screen.getByRole('button', { name: 'اختبار اختيار المرفق' }))
    expect(screen.getByRole('heading', { name: 'مركز صحي ضمن نطاق التأثر' })).toBeVisible()
    expect(screen.getByText(/الطريق المرتبط: طريق الملك سلمان/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: facilityGeo.facility_id })).toBeNull()
  })

  it('keeps a selected project when filters hide its map geometry', async () => {
    const user = userEvent.setup()
    const { onClearSelection } = renderMapEvidence()

    await user.click(
      screen.getByRole('button', { name: 'اختبار اختيار المشروع P010' }),
    )
    await user.click(screen.getByRole('button', { name: 'فتح' }))
    await user.selectOptions(screen.getByLabelText('الحالة'), 'planned')

    await waitFor(() => expect(onClearSelection).not.toHaveBeenCalled())
    expect(screen.getByLabelText('تفاصيل الحالة المختارة')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'توسعة الطريق' })).toBeVisible()
    expect(
      screen.queryByRole('button', { name: 'اختبار اختيار المشروع P010' }),
    ).not.toBeInTheDocument()
  })

  it('keeps score-unavailable road evidence safe', async () => {
    const user = userEvent.setup()
    renderMapEvidence({ scoresAvailable: false })

    await user.click(screen.getByRole('button', { name: 'اختبار اختيار الطريق' }))
    expect(screen.getByLabelText('تفاصيل الحالة المختارة')).toBeVisible()
    expect(screen.getAllByText(/غير متوفر/).length).toBeGreaterThan(0)
  })
})

describe('extended-profile badge follows the runtime data profile only', () => {
  it('shows the extended badge when the backend runtime is actually extended_demo', () => {
    render(
      <MapEvidenceHarness
        scoresAvailable
        onClearSelection={vi.fn()}
        runtimeDataProfile="extended_demo"
      />,
    )
    expect(screen.getByText('نطاق تجريبي موسع')).toBeInTheDocument()
  })

  it('does not show the extended badge under a baseline runtime', () => {
    render(
      <MapEvidenceHarness
        scoresAvailable
        onClearSelection={vi.fn()}
        runtimeDataProfile="baseline"
      />,
    )
    expect(screen.queryByText('نطاق تجريبي موسع')).not.toBeInTheDocument()
  })

  it('does not show the extended badge while the runtime profile is still unknown', () => {
    render(
      <MapEvidenceHarness
        scoresAvailable
        onClearSelection={vi.fn()}
        runtimeDataProfile={null}
      />,
    )
    expect(screen.queryByText('نطاق تجريبي موسع')).not.toBeInTheDocument()
  })
})

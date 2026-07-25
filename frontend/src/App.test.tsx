import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import App from './App'
import { installApiMock } from './test/fetchMock'
import { projectGeo, roadGeo, uoiPair } from './test/fixtures'

vi.mock('./lib/googleMapsConfig', () => ({
  readGoogleMapsConfig: () => ({ apiKey: '', mapId: '' }),
  isGoogleMapsConfigured: () => false,
  requireGoogleMapsMapId: () => '',
}))

const initialPaths = [
  '/api/geo/overview',
  '/api/uri/all',
  '/api/uii/all',
  '/api/projects',
  '/api/facilities',
  '/api/complaints',
  '/api/roads',
  '/api/road-adjacency',
  '/api/traffic',
]

beforeEach(() => {
  window.localStorage.setItem('rased.welcome.dismissed', '1')
})

function renderAt(
  href: string,
  overrides: Parameters<typeof installApiMock>[0] = {},
) {
  window.history.replaceState(null, '', href)
  installApiMock(overrides)
  return render(<App />)
}

describe('Arabic-first application shell', () => {
  it('renders the map workspace RTL shell and model date', async () => {
    // The Map workspace is now reached via the `view=map` state (Welcome and
    // Operational Overview precede it); the shell chrome is identical.
    const { container } = renderAt('/cockpit?view=map')

    // With no Google Maps key configured, the resilient schematic map renders
    // the real geometry instead of an empty configuration state.
    expect(await screen.findByText('عرض تخطيطي')).toBeVisible()
    const root = container.querySelector('.urban-app')
    expect(root).toHaveAttribute('lang', 'ar')
    expect(root).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement).toHaveAttribute('lang', 'ar')
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')

    expect(screen.getAllByRole('navigation', { name: 'مسار منصة راصد' })).toHaveLength(
      2,
    )
    for (const mapButton of screen.getAllByRole('button', { name: 'الخريطة' })) {
      expect(mapButton).toHaveAttribute('aria-current', 'page')
    }

    expect(
      await screen.findByText('بيانات النموذج حتى 15 يونيو 2025'),
    ).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('متصلة')).toBeInTheDocument())
  })

  it('renders the current loading state without crashing', () => {
    window.history.replaceState(null, '', '/cockpit?view=map')
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => undefined)))
    render(<App />)
    expect(screen.getByRole('status')).toHaveTextContent(
      /جاري تحميل بيانات الخريطة والمؤشرات/,
    )
  })

  it('marks the shell partially connected when one analytical endpoint fails', async () => {
    renderAt('/cockpit?view=map', {
      '/api/uii/all': new Error('UII unavailable'),
    })

    expect(await screen.findByText('عرض تخطيطي')).toBeVisible()
    expect(await screen.findByText('متصلة جزئيًا')).toBeInTheDocument()
    expect(screen.queryByText('متصلة', { exact: true })).not.toBeInTheDocument()
  })

  it('renders the full initial-request failure without crashing', async () => {
    renderAt(
      '/cockpit?view=map',
      Object.fromEntries(
        initialPaths.map((path) => [path, new Error(`${path} unavailable`)]),
      ),
    )

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('تعذر الاتصال بخدمة منصة راصد')
    expect(screen.getByText('غير متصلة')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeEnabled()
  })

  it('keeps successful empty datasets safe', async () => {
    renderAt('/cockpit?view=map', {
      '/api/geo/overview': {
        roads: [],
        projects: [],
        facilities: [],
        districts: [],
        counts: { roads: 0, projects: 0, facilities: 0, districts: 0 },
        calculated_at: '2025-06-15T00:00:00',
      },
      '/api/uri/all': { results: [], count: 0, calculated_at: '2025-06-15' },
      '/api/uii/all': { results: [], count: 0, calculated_at: '2025-06-15' },
      '/api/projects': [],
      '/api/facilities': [],
      '/api/complaints': [],
      '/api/roads': [],
      '/api/road-adjacency': [],
      '/api/traffic': [],
    })

    // Empty spatial datasets: the schematic map has nothing to project, so it
    // shows its no-data state rather than a broken canvas.
    expect(
      await screen.findByText(
        'لا توجد بيانات مكانية لعرضها في العرض التخطيطي.',
      ),
    ).toBeVisible()
    await waitFor(() => expect(screen.getByText('متصلة')).toBeInTheDocument())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('canonical cockpit routing', () => {
  it('opens the Welcome entry page at the product root', async () => {
    renderAt('/')

    // The root is the real Welcome page (not the map): the primary entry
    // action leads into the operational product.
    expect(
      await screen.findByRole('button', {
        name: 'الدخول إلى مركز القرار البلدي',
      }),
    ).toBeVisible()
    await waitFor(() => expect(window.location.pathname).toBe('/cockpit'))
    expect(window.location.search).toBe('')
  })

  it('enters the Operational Overview from the Welcome page', async () => {
    const user = userEvent.setup()
    renderAt('/')

    await user.click(
      await screen.findByRole('button', {
        name: 'الدخول إلى مركز القرار البلدي',
      }),
    )

    // Overview comes before the map: its lead-case opener is visible and the
    // URL records the durable view state.
    expect(
      await screen.findByRole('heading', {
        name: 'ابدأ بالحالة التي تتطلب المراجعة الآن',
      }),
    ).toBeVisible()
    expect(window.location.search).toBe('?view=overview')
  })

  it.each([
    [
      '/cockpit?entity=road:R001',
      'طريق الملك سلمان — القسم الشمالي',
    ],
    ['/cockpit?entity=project:P010', 'توسعة الطريق'],
    ['/cockpit?entity=facility:F001', 'مركز صحي ضمن نطاق التأثر'],
  ])('restores a direct entity link %s', async (href, heading) => {
    renderAt(href)

    expect(
      await screen.findByRole('heading', { name: heading }),
    ).toBeVisible()
    expect(window.location.pathname + window.location.search).toBe(href)
  })

  it('restores a valid coordination pair in the transitional surface', async () => {
    renderAt('/cockpit?pair=P010,P011')

    expect(
      await screen.findByRole('heading', {
        name: 'توسعة الطريق + تمديدات ألياف بصرية',
      }),
    ).toBeVisible()
    expect(await screen.findByText(/لا يدمج المشاريع/)).toBeInTheDocument()
  })

  it('shows an explicit unavailable state for an unknown valid ID', async () => {
    renderAt('/cockpit?entity=road:R999')

    expect(
      await screen.findByRole('heading', {
        name: 'الحالة المطلوبة غير متاحة',
      }),
    ).toBeVisible()
    expect(window.location.search).toBe('?entity=road:R999')
  })

  it('neutralizes malformed state and keeps valid pair precedence', async () => {
    // A malformed selection reduces to the neutral entry, i.e. the Welcome page.
    const { unmount } = renderAt('/cockpit?entity=road:nope')
    expect(
      await screen.findByRole('button', {
        name: 'الدخول إلى مركز القرار البلدي',
      }),
    ).toBeVisible()
    await waitFor(() => expect(window.location.search).toBe(''))
    unmount()

    renderAt('/cockpit?entity=road:R001&pair=P010,P011')
    expect(
      await screen.findByRole('heading', {
        name: 'توسعة الطريق + تمديدات ألياف بصرية',
      }),
    ).toBeVisible()
    await waitFor(() =>
      expect(window.location.search).toBe('?pair=P010,P011'),
    )
  })

  it('uses the semantic entity list to push and clear canonical cases', async () => {
    const user = userEvent.setup()
    renderAt(
      '/cockpit?view=map&layers=roads,projects&status=planned&tab=methodology',
    )
    await screen.findByText('عرض تخطيطي')

    await user.click(screen.getByRole('button', { name: 'فتح' }))
    const results = screen.getByLabelText('نتائج الكيانات')
    await user.click(within(results).getByRole('button', { name: /R001/ }))

    expect(window.location.search).toContain('entity=road:R001')
    expect(window.location.search).toContain('layers=roads,projects')
    expect(window.location.search).toContain('status=planned')
    expect(window.location.search).toContain('tab=methodology')

    await user.click(
      screen.getByRole('button', { name: 'إغلاق تفاصيل الحالة المختارة' }),
    )
    expect(window.location.search).not.toContain('entity=')
    expect(window.location.search).toContain('layers=roads,projects')
    expect(window.location.search).toContain('status=planned')
    expect(window.location.search).not.toContain('tab=')
  })

  it('does not navigate when the current case is selected again', async () => {
    const user = userEvent.setup()
    renderAt('/cockpit?entity=road:R001')
    await screen.findByRole('heading', {
      name: 'طريق الملك سلمان — القسم الشمالي',
    })
    const pushSpy = vi.spyOn(window.history, 'pushState')

    await user.click(screen.getByRole('button', { name: 'فتح' }))
    await user.click(
      within(screen.getByLabelText('نتائج الكيانات')).getByRole('button', {
        name: /R001/,
      }),
    )

    expect(pushSpy).not.toHaveBeenCalled()
  })

  it('restores road and project cases through Back and Forward', async () => {
    const user = userEvent.setup()
    renderAt('/cockpit?view=map')
    await screen.findByText('عرض تخطيطي')
    await user.click(screen.getByRole('button', { name: 'فتح' }))
    const results = screen.getByLabelText('نتائج الكيانات')

    await user.click(within(results).getByRole('button', { name: /R001/ }))
    await user.click(within(results).getByRole('button', { name: /P010/ }))
    expect(window.location.search).toBe('?entity=project:P010')

    window.history.back()
    await waitFor(() =>
      expect(window.location.search).toBe('?entity=road:R001'),
    )
    expect(
      await screen.findByRole('heading', {
        name: 'طريق الملك سلمان — القسم الشمالي',
      }),
    ).toBeVisible()

    window.history.forward()
    await waitFor(() =>
      expect(window.location.search).toBe('?entity=project:P010'),
    )
    expect(
      await screen.findByRole('heading', { name: 'توسعة الطريق' }),
    ).toBeVisible()
  })

  it('keeps the project URL and presentation through partial API failure', async () => {
    renderAt('/cockpit?entity=project:P010', {
      '/api/uii/all': new Error('UII unavailable'),
    })

    expect(
      await screen.findByRole('heading', { name: 'توسعة الطريق' }),
    ).toBeVisible()
    expect(window.location.search).toBe('?entity=project:P010')
    expect(await screen.findByText('متصلة جزئيًا')).toBeInTheDocument()
  })
})

describe('judge journey preflight and demo truth', () => {
  const extendedGeoOverview = {
    roads: [
      { ...roadGeo, road_id: 'R003', road_name: 'طريق أبي بكر الصديق', district: 'الصحافة' },
      { ...roadGeo, road_id: 'R013', road_name: 'المحور الرئيسي بحي العارض', district: 'العارض' },
    ],
    projects: [
      { ...projectGeo, project_id: 'P007', road_id: 'R003' },
      { ...projectGeo, project_id: 'P008', road_id: 'R003' },
      { ...projectGeo, project_id: 'P031', road_id: 'R013' },
    ],
    facilities: [],
    districts: [],
    counts: { roads: 2, projects: 3, facilities: 0, districts: 0 },
    calculated_at: '2025-06-15T00:00:00',
  }
  const extendedUriAll = {
    results: [
      { road_id: 'R003', road_node_id: 'road:R003', final_score: 53, band: 'Poor', calculated_at: '2025-06-15T00:00:00' },
      { road_id: 'R013', road_node_id: 'road:R013', final_score: 44, band: 'Poor', calculated_at: '2025-06-15T00:00:00' },
    ],
    count: 2,
    calculated_at: '2025-06-15T00:00:00',
  }
  const extendedUiiAll = {
    results: [
      { project_id: 'P007', project_node_id: 'project:P007', affected_road_ids: ['R003'], final_score: 44, band: 'Moderate', calculated_at: '2025-06-15T00:00:00' },
      { project_id: 'P008', project_node_id: 'project:P008', affected_road_ids: ['R003'], final_score: 42, band: 'Moderate', calculated_at: '2025-06-15T00:00:00' },
      { project_id: 'P031', project_node_id: 'project:P031', affected_road_ids: ['R013'], final_score: 70, band: 'Severe', calculated_at: '2025-06-15T00:00:00' },
    ],
    count: 3,
    calculated_at: '2025-06-15T00:00:00',
  }
  const p007p008Pair = {
    project_id_a: 'P007',
    project_id_b: 'P008',
    final_score: 75,
    band: 'Strong',
    breakdown: uoiPair.breakdown,
    weighted_contributions: [],
    calculated_at: '2025-06-15T00:00:00',
    explanation_notes: [],
  }

  it('refuses to start judge mode under baseline (extended-only cases missing) and explains why', async () => {
    const user = userEvent.setup()
    renderAt('/cockpit?view=overview')
    await screen.findByRole('heading', { name: 'ابدأ بالحالة التي تتطلب المراجعة الآن' })

    await user.click(await screen.findByRole('button', { name: 'فتح الخريطة الكاملة ←' }))
    await screen.findByRole('button', { name: 'وضع العرض' })
    await user.click(screen.getByRole('button', { name: 'وضع العرض' }))

    expect(
      await screen.findByText('تعذر بدء وضع العرض أمام لجنة التحكيم:'),
    ).toBeInTheDocument()
    expect(screen.getByText(/P031/)).toBeInTheDocument()
    expect(screen.getByText(/R013/)).toBeInTheDocument()
    expect(window.location.search).not.toContain('mode=judge')
  })

  it('runs the full extended judge journey once every demo-truth case is available', async () => {
    const user = userEvent.setup()
    renderAt('/cockpit?view=overview', {
      '/api/geo/overview': extendedGeoOverview,
      '/api/uri/all': extendedUriAll,
      '/api/uii/all': extendedUiiAll,
      '/api/uoi/pair': p007p008Pair,
      '/api/meta/model-context': {
        reference_date: '2025-06-15',
        context_type: 'prototype_model',
        is_live: false,
        data_profile: 'baseline',
        dataset_counts: { roads: 2, projects: 3, facilities: 0, districts: 0 },
      },
    })
    await screen.findByRole('heading', { name: 'ابدأ بالحالة التي تتطلب المراجعة الآن' })
    await user.click(await screen.findByRole('button', { name: 'فتح الخريطة الكاملة ←' }))
    await screen.findByRole('button', { name: 'وضع العرض' })

    await user.click(screen.getByRole('button', { name: 'وضع العرض' }))
    expect(screen.queryByText('تعذر بدء وضع العرض أمام لجنة التحكيم:')).not.toBeInTheDocument()
    await waitFor(() => expect(window.location.search).toContain('mode=judge'))
    expect(await screen.findByText('الخطوة 1 من 6')).toBeInTheDocument()

    const next = () => screen.getByRole('button', { name: 'التالي' })

    await user.click(next())
    await waitFor(() => expect(window.location.search).toContain('entity=road:R003'))
    expect(screen.getByText('الخطوة 2 من 6')).toBeInTheDocument()

    await user.click(next())
    await waitFor(() => expect(window.location.search).toContain('pair=P007,P008'))
    expect(screen.getByText('الخطوة 3 من 6')).toBeInTheDocument()

    await user.click(next())
    await waitFor(() => expect(window.location.search).toContain('entity=project:P031'))
    expect(screen.getByText('الخطوة 4 من 6')).toBeInTheDocument()

    await user.click(next())
    await waitFor(() => expect(window.location.search).toContain('entity=road:R013'))
    expect(screen.getByText('الخطوة 5 من 6')).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: 'تقييم ما قبل التنفيذ' }),
    ).toBeVisible()
    expect(
      screen.queryByRole('heading', { name: 'معاينة إشعار السكان' }),
    ).not.toBeInTheDocument()

    await user.click(next())
    await waitFor(() => expect(window.location.search).toContain('entity=project:P031'))
    expect(screen.getByText('الخطوة 6 من 6')).toBeInTheDocument()
    expect(next()).toBeDisabled()
    expect(
      screen.queryByRole('heading', { name: 'تقييم ما قبل التنفيذ' }),
    ).not.toBeInTheDocument()
    const residentDialog = await screen.findByRole('dialog', {
      name: 'معاينة إشعار السكان',
    })
    expect(residentDialog).toBeVisible()
    expect(residentDialog).toHaveTextContent('توسعة الطريق')
    expect(residentDialog).toHaveTextContent('المحور الرئيسي بحي العارض')

    const previous = () => screen.getByRole('button', { name: 'السابق' })

    await user.click(previous())
    await waitFor(() => expect(window.location.search).toContain('entity=road:R013'))
    expect(screen.getByText('الخطوة 5 من 6')).toBeInTheDocument()
    expect(
      screen.queryByRole('dialog', { name: 'معاينة إشعار السكان' }),
    ).not.toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { name: 'تقييم ما قبل التنفيذ' }),
    ).toBeVisible()

    await user.click(previous())
    await waitFor(() => expect(window.location.search).toContain('entity=project:P031'))
    expect(screen.getByText('الخطوة 4 من 6')).toBeInTheDocument()
    expect(
      screen.queryByRole('dialog', { name: 'معاينة إشعار السكان' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'تقييم ما قبل التنفيذ' }),
    ).not.toBeInTheDocument()

    // Demo Reset returns to the overview and clears the judge/entity state.
    await user.click(screen.getByRole('button', { name: 'إنهاء الجولة وإعادة ضبط العرض' }))
    await waitFor(() => expect(window.location.search).toBe('?view=overview'))
    expect(
      await screen.findByRole('heading', { name: 'ابدأ بالحالة التي تتطلب المراجعة الآن' }),
    ).toBeVisible()
  })

  it('starts judge mode into a clean, known state even from a URL carrying filters/layers/tab', async () => {
    renderAt(
      '/cockpit?view=map&layers=roads,projects&status=planned&tab=methodology&mode=judge',
      {
        '/api/geo/overview': extendedGeoOverview,
        '/api/uri/all': extendedUriAll,
        '/api/uii/all': extendedUiiAll,
        '/api/uoi/pair': p007p008Pair,
        '/api/meta/model-context': {
          reference_date: '2025-06-15',
          context_type: 'prototype_model',
          is_live: false,
          data_profile: 'baseline',
          dataset_counts: { roads: 2, projects: 3, facilities: 0, districts: 0 },
        },
      },
    )

    expect(await screen.findByText('الخطوة 1 من 6')).toBeInTheDocument()
    await waitFor(() => expect(window.location.search).toBe('?mode=judge&view=overview'))
    expect(
      await screen.findByRole('heading', { name: 'ابدأ بالحالة التي تتطلب المراجعة الآن' }),
    ).toBeVisible()
  })

  it('refuses a direct ?mode=judge deep link under baseline just like the toggle button', async () => {
    renderAt('/cockpit?entity=road:R001&mode=judge')

    expect(
      await screen.findByText('تعذر بدء وضع العرض أمام لجنة التحكيم:'),
    ).toBeInTheDocument()
    await waitFor(() => expect(window.location.search).not.toContain('mode=judge'))
    expect(screen.queryByText(/الخطوة \d من 6/)).not.toBeInTheDocument()
  })

  it('opens a direct ?mode=judge deep link even when the coordination-pair request settles after the other initial requests', async () => {
    // Regression test for a real race: geo/model-context/etc. used to flip
    // `mapData.loading` to false as soon as geo overview alone resolved,
    // before the separately-fetched P007/P008 coordination pair had settled.
    // A slower coordination-pair response (staggered here on purpose) used to
    // make the preflight check run early, see it as unavailable, and strip
    // `mode=judge` from the URL for good — even though the pair would have
    // resolved a moment later. This never surfaced in other tests because the
    // mocked fetch there resolves every path in lockstep.
    window.history.replaceState(null, '', '/cockpit?entity=road:R001&mode=judge')
    const baseMock = installApiMock({
      '/api/geo/overview': extendedGeoOverview,
      '/api/uri/all': extendedUriAll,
      '/api/uii/all': extendedUiiAll,
      '/api/uoi/pair': p007p008Pair,
      '/api/meta/model-context': {
        reference_date: '2025-06-15',
        context_type: 'prototype_model',
        is_live: false,
        data_profile: 'baseline',
        dataset_counts: { roads: 2, projects: 3, facilities: 0, districts: 0 },
      },
    })
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        const url = typeof input === 'string' ? input : input.toString()
        if (!url.includes('/api/uoi/pair')) return baseMock(input)
        return new Promise((resolve) => {
          setTimeout(() => resolve(baseMock(input)), 40)
        })
      }),
    )

    render(<App />)

    expect(await screen.findByText('الخطوة 1 من 6')).toBeInTheDocument()
    expect(window.location.search).toContain('mode=judge')
  })
})

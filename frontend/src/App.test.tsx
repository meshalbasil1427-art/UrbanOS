import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import App from './App'
import { installApiMock } from './test/fetchMock'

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
  it('renders the current map-first RTL shell and model date', async () => {
    installApiMock()
    const { container } = render(<App />)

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
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => undefined)))
    render(<App />)
    expect(screen.getByRole('status')).toHaveTextContent(
      /جاري تحميل بيانات الخريطة والمؤشرات/,
    )
  })

  it('marks the shell partially connected when one analytical endpoint fails', async () => {
    installApiMock({
      '/api/uii/all': new Error('UII unavailable'),
    })
    render(<App />)

    expect(await screen.findByText('عرض تخطيطي')).toBeVisible()
    expect(await screen.findByText('متصلة جزئيًا')).toBeInTheDocument()
    expect(screen.queryByText('متصلة', { exact: true })).not.toBeInTheDocument()
  })

  it('renders the full initial-request failure without crashing', async () => {
    installApiMock(
      Object.fromEntries(
        initialPaths.map((path) => [path, new Error(`${path} unavailable`)]),
      ),
    )
    render(<App />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('تعذر الاتصال بخدمة منصة راصد')
    expect(screen.getByText('غير متصلة')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeEnabled()
  })

  it('keeps successful empty datasets safe', async () => {
    installApiMock({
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
    render(<App />)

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
  it('resolves the legacy root and neutral cockpit safely', async () => {
    renderAt('/')

    expect(await screen.findByText('القرار يبدأ من الطريق')).toBeVisible()
    await waitFor(() => expect(window.location.pathname).toBe('/cockpit'))
    expect(window.location.search).toBe('')
  })

  it.each([
    [
      '/cockpit?entity=road:R001',
      'طريق الملك سلمان — القسم الشمالي',
    ],
    ['/cockpit?entity=project:P010', 'توسعة الطريق'],
    ['/cockpit?entity=facility:F001', 'مركز صحي تجريبي'],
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
    const { unmount } = renderAt('/cockpit?entity=road:nope')
    expect(await screen.findByText('القرار يبدأ من الطريق')).toBeVisible()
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
      '/cockpit?layers=roads,projects&status=planned&tab=methodology',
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
    renderAt('/cockpit')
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

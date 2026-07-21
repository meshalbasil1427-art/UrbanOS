import { render, screen, waitFor } from '@testing-library/react'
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

describe('Arabic-first application shell', () => {
  it('renders the current map-first RTL shell and model date', async () => {
    installApiMock()
    const { container } = render(<App />)

    expect(await screen.findByText('إعدادات خرائط Google غير مكتملة')).toBeVisible()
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

    expect(await screen.findByText('إعدادات خرائط Google غير مكتملة')).toBeVisible()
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

    expect(await screen.findByText('إعدادات خرائط Google غير مكتملة')).toBeVisible()
    await waitFor(() => expect(screen.getByText('متصلة')).toBeInTheDocument())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

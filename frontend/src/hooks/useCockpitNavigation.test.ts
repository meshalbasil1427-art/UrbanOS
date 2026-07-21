import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { parseCockpitUrl } from '../lib/cockpitUrlState'
import { useCockpitNavigation } from './useCockpitNavigation'

beforeEach(() => {
  window.history.replaceState(null, '', '/cockpit')
})

describe('useCockpitNavigation', () => {
  it('replaces the legacy root with a canonical cockpit URL', async () => {
    window.history.replaceState(null, '', '/?entity=road:R001')
    renderHook(useCockpitNavigation)

    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe(
        '/cockpit?entity=road:R001',
      ),
    )
  })

  it('canonicalizes malformed state without throwing', async () => {
    window.history.replaceState(
      null,
      '',
      '/cockpit?entity=road:nope&unknown=value',
    )
    const { result } = renderHook(useCockpitNavigation)

    await waitFor(() => expect(result.current.href).toBe('/cockpit'))
    expect(result.current.urlState.selection).toEqual({ kind: 'neutral' })
  })

  it('does not push duplicate entries for the current case', () => {
    const pushSpy = vi.spyOn(window.history, 'pushState')
    const { result } = renderHook(useCockpitNavigation)
    const roadState = parseCockpitUrl('/cockpit?entity=road:R001').state

    act(() => {
      expect(result.current.navigate(roadState)).toBe(true)
      expect(result.current.navigate(roadState)).toBe(false)
    })

    expect(pushSpy).toHaveBeenCalledTimes(1)
  })

  it('restores prior and later cases through Back and Forward', async () => {
    const { result } = renderHook(useCockpitNavigation)
    const roadState = parseCockpitUrl('/cockpit?entity=road:R001').state
    const projectState = parseCockpitUrl('/cockpit?entity=project:P010').state

    act(() => {
      result.current.navigate(roadState)
      result.current.navigate(projectState)
    })
    expect(result.current.urlState.selection).toEqual(projectState.selection)

    act(() => window.history.back())
    await waitFor(() =>
      expect(result.current.urlState.selection).toEqual(roadState.selection),
    )

    act(() => window.history.forward())
    await waitFor(() =>
      expect(result.current.urlState.selection).toEqual(projectState.selection),
    )
  })
})

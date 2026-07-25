import { describe, expect, it } from 'vitest'

import { tomTomBaseTileUrl, tomTomFlowTileUrl, tomTomIncidentTileUrl } from './tomTomConfig'

describe('TomTom Orbis traffic-flow raster URL', () => {
  it('uses the supported `light` traffic-flow style', () => {
    const url = tomTomFlowTileUrl()
    expect(url).toContain('style=light')
  })

  it('never requests the unsupported `relative` traffic-flow style', () => {
    const url = tomTomFlowTileUrl()
    expect(url).not.toContain('style=relative')
  })

  it('preserves apiVersion=2', () => {
    expect(tomTomFlowTileUrl()).toContain('apiVersion=2')
  })

  it('preserves tileSize=256', () => {
    expect(tomTomFlowTileUrl()).toContain('tileSize=256')
  })

  it('targets the existing Orbis traffic-flow raster endpoint', () => {
    expect(tomTomFlowTileUrl()).toContain(
      'https://api.tomtom.com/maps/orbis/traffic/flow/raster/tile/{z}/{x}/{y}',
    )
  })
})

describe('TomTom Orbis base-map and incident raster URLs (unchanged by the hotfix)', () => {
  it('keeps the base-map style untouched', () => {
    expect(tomTomBaseTileUrl()).toContain('style=street-light')
    expect(tomTomBaseTileUrl()).toContain('apiVersion=2')
    expect(tomTomBaseTileUrl()).toContain('tileSize=256')
  })

  it('keeps the incident-layer style untouched', () => {
    expect(tomTomIncidentTileUrl()).toContain('style=dark')
  })
})

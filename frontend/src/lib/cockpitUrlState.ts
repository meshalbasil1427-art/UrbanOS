import type {
  CockpitEntityKind,
  CockpitProjectPair,
} from '../types/cockpitCase'

export const COCKPIT_PATH = '/cockpit'

export const COCKPIT_LAYERS = [
  'roads',
  'projects',
  'facilities',
  'districts',
] as const

export const COCKPIT_EVIDENCE_TABS = [
  'summary',
  'evidence',
  'relationships',
  'history',
  'methodology',
] as const

/**
 * Named product views. `view` makes the current page durable and deep-linkable
 * (Welcome → Overview → Map) without a second router. It is only serialized
 * when it differs from the natural default for the current selection, so
 * existing canonical case links (?entity=road:R001) stay byte-for-byte stable.
 */
export const COCKPIT_VIEWS = [
  'overview',
  'roadFile',
  'conflicts',
  'trafficImpact',
  'readiness',
  'map',
] as const

export type CockpitLayer = (typeof COCKPIT_LAYERS)[number]
export type CockpitEvidenceTab = (typeof COCKPIT_EVIDENCE_TABS)[number]
export type CockpitView = (typeof COCKPIT_VIEWS)[number]
export type CockpitUrlEntityKind = Exclude<CockpitEntityKind, 'district'>

export type CockpitUrlSelection =
  | { kind: 'neutral' }
  | {
      kind: 'entity'
      entity: { kind: CockpitUrlEntityKind; id: string }
    }
  | { kind: 'pair'; projectIds: CockpitProjectPair }

export interface CockpitUrlFilters {
  status?: string
  projectType?: string
  agency?: string
  uiiBand?: string
  district?: string
  query?: string
}

export interface CockpitUrlState {
  selection: CockpitUrlSelection
  /** `null` means use product defaults; an empty array means all layers off. */
  layers: CockpitLayer[] | null
  filters: CockpitUrlFilters
  evidenceTab: CockpitEvidenceTab
  presentationMode?: 'judge'
  /**
   * Current product view. `undefined` is the entry state: with no selection it
   * resolves to the Welcome page; with a selection it resolves to the Map
   * workspace (so canonical case deep links open the case directly).
   */
  view?: CockpitView
}

/**
 * The view a state resolves to when no explicit `view` param is present:
 * a selection opens the Map workspace, otherwise the caller shows Welcome.
 */
function naturalView(selection: CockpitUrlSelection): CockpitView | undefined {
  return selection.kind === 'neutral' ? undefined : 'map'
}

export interface CockpitUrlParseResult {
  state: CockpitUrlState
  /** Malformed or unsupported values are ignored rather than throwing. */
  issues: string[]
}

/** Camera and scroll position are session navigation details, not shareable state. */
export interface CockpitBrowserHistoryState {
  camera?: {
    lat: number
    lng: number
    zoom: number
    heading?: number
    tilt?: number
  }
  panelScrollTop?: number
}

/** Only durable user preferences belong in local storage. */
export interface CockpitLocalPreferences {
  railExpanded?: boolean
  density?: 'comfortable' | 'compact'
  welcomeDismissed?: boolean
}

const ENTITY_PATTERNS: Record<CockpitUrlEntityKind, RegExp> = {
  road: /^R\d{3,}$/,
  project: /^P\d{3,}$/,
  facility: /^F\d{3,}$/,
}

const KNOWN_PARAMETERS = new Set([
  'entity',
  'pair',
  'layers',
  'status',
  'type',
  'agency',
  'uii',
  'district',
  'q',
  'tab',
  'mode',
  'view',
])

function normalizeEntityId(
  kind: CockpitUrlEntityKind,
  id: string,
): string | null {
  const normalized = id.toUpperCase()
  return ENTITY_PATTERNS[kind].test(normalized) ? normalized : null
}

function normalizeProjectPair(
  projectIds: readonly string[],
): CockpitProjectPair | null {
  if (projectIds.length !== 2) return null
  const first = normalizeEntityId('project', projectIds[0]?.trim() ?? '')
  const second = normalizeEntityId('project', projectIds[1]?.trim() ?? '')
  if (!first || !second || first === second) return null
  return first.localeCompare(second) <= 0 ? [first, second] : [second, first]
}

function normalizeToken(value: string | undefined): string | undefined {
  const normalized = value?.trim()
  return normalized && /^[\p{L}\p{N}_-]{1,64}$/u.test(normalized)
    ? normalized
    : undefined
}

function normalizeText(value: string | undefined): string | undefined {
  const normalized = value?.trim()
  if (!normalized || normalized.length > 120) return undefined
  const hasControlCharacter = Array.from(normalized).some((character) => {
    const code = character.charCodeAt(0)
    return code <= 31 || code === 127
  })
  return hasControlCharacter ? undefined : normalized
}

function parseEntity(value: string | null): CockpitUrlSelection | null {
  if (!value) return null
  const separator = value.indexOf(':')
  if (separator <= 0) return null

  const kind = value.slice(0, separator).toLowerCase() as CockpitUrlEntityKind
  const pattern = ENTITY_PATTERNS[kind]
  if (!pattern) return null
  const id = normalizeEntityId(kind, value.slice(separator + 1))
  if (!id) return null
  return { kind: 'entity', entity: { kind, id } }
}

function parsePair(value: string | null): CockpitUrlSelection | null {
  if (!value) return null
  const projectIds = normalizeProjectPair(value.split(','))
  return projectIds ? { kind: 'pair', projectIds } : null
}

function readToken(
  params: URLSearchParams,
  key: string,
  issues: string[],
): string | undefined {
  const value = params.get(key)
  const normalized = normalizeToken(value ?? undefined)
  if (!value?.trim()) return undefined
  if (!normalized) {
    issues.push(`invalid_${key}`)
    return undefined
  }
  return normalized
}

function readText(
  params: URLSearchParams,
  key: string,
  issues: string[],
): string | undefined {
  const value = params.get(key)
  const normalized = normalizeText(value ?? undefined)
  if (!value?.trim()) return undefined
  if (!normalized) {
    issues.push(`invalid_${key}`)
    return undefined
  }
  return normalized
}

export function parseCockpitUrl(input: string | URL): CockpitUrlParseResult {
  const url =
    input instanceof URL ? input : new URL(input, 'https://rased.local')
  const issues: string[] = []

  if (url.pathname !== COCKPIT_PATH && url.pathname !== '/') {
    issues.push('unsupported_path')
  }

  for (const key of url.searchParams.keys()) {
    if (!KNOWN_PARAMETERS.has(key)) issues.push(`unknown_parameter:${key}`)
  }

  const rawPair = url.searchParams.get('pair')
  const rawEntity = url.searchParams.get('entity')
  const pair = parsePair(rawPair)
  const entity = parseEntity(rawEntity)

  if (rawPair && !pair) issues.push('invalid_pair')
  if (rawEntity && !entity) issues.push('invalid_entity')

  let selection: CockpitUrlSelection = { kind: 'neutral' }
  if (pair) {
    selection = pair
    if (entity) issues.push('entity_ignored_for_pair')
  } else if (entity) {
    selection = entity
  }

  let layers: CockpitLayer[] | null = null
  if (url.searchParams.has('layers')) {
    const requested = (url.searchParams.get('layers') ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
    const valid = new Set<CockpitLayer>()
    for (const layer of requested) {
      if ((COCKPIT_LAYERS as readonly string[]).includes(layer)) {
        valid.add(layer as CockpitLayer)
      } else {
        issues.push(`invalid_layer:${layer}`)
      }
    }
    layers = COCKPIT_LAYERS.filter((layer) => valid.has(layer))
  }

  const rawTab = url.searchParams.get('tab')
  const evidenceTab = COCKPIT_EVIDENCE_TABS.includes(
    rawTab as CockpitEvidenceTab,
  )
    ? (rawTab as CockpitEvidenceTab)
    : 'summary'
  if (rawTab && evidenceTab === 'summary' && rawTab !== 'summary') {
    issues.push('invalid_tab')
  }

  const rawView = url.searchParams.get('view')
  let view: CockpitView | undefined
  if (rawView) {
    if ((COCKPIT_VIEWS as readonly string[]).includes(rawView)) {
      view = rawView as CockpitView
    } else {
      issues.push('invalid_view')
    }
  }
  // A view identical to the natural default carries no information, so it is
  // dropped from state to keep canonical case links free of a `view` param.
  if (view && view === naturalView(selection)) view = undefined

  return {
    state: {
      selection,
      layers,
      filters: {
        status: readToken(url.searchParams, 'status', issues),
        projectType: readToken(url.searchParams, 'type', issues),
        agency: readToken(url.searchParams, 'agency', issues),
        uiiBand: readToken(url.searchParams, 'uii', issues),
        district: readText(url.searchParams, 'district', issues),
        query: readText(url.searchParams, 'q', issues),
      },
      evidenceTab,
      presentationMode: url.searchParams.get('mode') === 'judge' ? 'judge' : undefined,
      view,
    },
    issues,
  }
}

export function serializeCockpitUrl(state: CockpitUrlState): string {
  const params = new URLSearchParams()

  if (state.selection.kind === 'entity') {
    const id = normalizeEntityId(
      state.selection.entity.kind,
      state.selection.entity.id,
    )
    if (id) params.set('entity', `${state.selection.entity.kind}:${id}`)
  } else if (state.selection.kind === 'pair') {
    const projectIds = normalizeProjectPair(state.selection.projectIds)
    if (projectIds) params.set('pair', projectIds.join(','))
  }

  if (state.layers !== null) {
    const selected = new Set(state.layers)
    params.set(
      'layers',
      COCKPIT_LAYERS.filter((layer) => selected.has(layer)).join(','),
    )
  }

  const filters: [string, string | undefined, (value: string | undefined) => string | undefined][] = [
    ['status', state.filters.status, normalizeToken],
    ['type', state.filters.projectType, normalizeToken],
    ['agency', state.filters.agency, normalizeToken],
    ['uii', state.filters.uiiBand, normalizeToken],
    ['district', state.filters.district, normalizeText],
    ['q', state.filters.query, normalizeText],
  ]
  for (const [key, value, normalize] of filters) {
    const normalized = normalize(value)
    if (normalized) params.set(key, normalized)
  }

  if (state.evidenceTab !== 'summary') {
    params.set('tab', state.evidenceTab)
  }

  if (state.presentationMode === 'judge') params.set('mode', 'judge')

  // Only serialize `view` when it differs from the natural default, so
  // canonical case links (?entity=road:R001) never grow a redundant param.
  if (state.view && state.view !== naturalView(state.selection)) {
    params.set('view', state.view)
  }

  const query = params
    .toString()
    .replaceAll('%3A', ':')
    .replaceAll('%2C', ',')
  return query ? `${COCKPIT_PATH}?${query}` : COCKPIT_PATH
}

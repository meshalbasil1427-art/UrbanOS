import { DEFAULT_TOMTOM_VISUAL_LAYERS, type TomTomVisualLayerState } from '../types/mapDecision'

export const TOMTOM_LAYER_STORAGE_KEY = 'rased:tomtom-visual-layers:v2'

export function readTomTomLayers(): TomTomVisualLayerState {
  if (typeof window === 'undefined') return DEFAULT_TOMTOM_VISUAL_LAYERS
  try {
    const stored = JSON.parse(
      window.sessionStorage.getItem(TOMTOM_LAYER_STORAGE_KEY) ?? '{}',
    ) as Partial<TomTomVisualLayerState>
    return { ...DEFAULT_TOMTOM_VISUAL_LAYERS, ...stored }
  } catch {
    return DEFAULT_TOMTOM_VISUAL_LAYERS
  }
}

export function writeTomTomLayers(layers: TomTomVisualLayerState): void {
  if (typeof window === 'undefined') return
  window.sessionStorage.setItem(TOMTOM_LAYER_STORAGE_KEY, JSON.stringify(layers))
}

/** Demo Reset must not leave layers toggled on during the judge tour behind. */
export function clearTomTomLayerPreference(): void {
  if (typeof window === 'undefined') return
  window.sessionStorage.removeItem(TOMTOM_LAYER_STORAGE_KEY)
}

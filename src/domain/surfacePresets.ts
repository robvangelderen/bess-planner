import type { HexColor } from '@/types/domain'

/** Named fill colors for terrain surfaces (water, grass, etc.). */
export const SURFACE_FILL_PRESETS = [
  { id: 'grass', label: 'Grass', color: '#4ade80' as HexColor },
  { id: 'water', label: 'Water', color: '#38bdf8' as HexColor },
  { id: 'dirt', label: 'Dirt', color: '#a16207' as HexColor },
  { id: 'sand', label: 'Sand', color: '#fde68a' as HexColor },
  { id: 'gravel', label: 'Gravel', color: '#78716c' as HexColor },
  { id: 'wetland', label: 'Wetland', color: '#166534' as HexColor },
  { id: 'snow', label: 'Snow', color: '#f1f5f9' as HexColor },
] as const

export type SurfaceFillPresetId = (typeof SURFACE_FILL_PRESETS)[number]['id']

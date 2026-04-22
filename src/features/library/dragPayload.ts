import type { Id } from '@/types/domain'

export type DragPayload =
  | { kind: 'builtin'; key: BuiltinAssetKey }
  | { kind: 'uploaded'; assetId: Id }
  | { kind: 'folderModel'; fileName: string; url: string; format: 'fbx' | 'gltf'; displayName: string }

export type BuiltinAssetKey =
  | 'container_10ft'
  | 'container_20ft'
  | 'container_40ft'
  | 'container_custom'
  | 'solar_array'
  | 'tree'
  | 'bush'
  | 'energy_house'
  | 'transformer'
  | 'infrastructure'

const MIME = 'application/x-bess-planner-asset'
const FALLBACK = 'text/plain'

export function setDragPayload(dt: DataTransfer, payload: DragPayload) {
  const encoded = JSON.stringify(payload)
  dt.setData(MIME, encoded)
  // Some browsers only expose custom MIME data reliably if a "standard" type is also set.
  dt.setData(FALLBACK, encoded)
  dt.effectAllowed = 'copy'
}

export function getDragPayload(dt: DataTransfer): DragPayload | null {
  const raw = dt.getData(MIME) || dt.getData(FALLBACK)
  if (!raw) return null
  try {
    return JSON.parse(raw) as DragPayload
  } catch {
    return null
  }
}


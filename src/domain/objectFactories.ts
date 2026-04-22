import type { ContainerPreset, HexColor, Id, PlacedObject, SemanticClassType, Vec3 } from '@/types/domain'
import { createId } from '@/domain/ids'

function semanticForKind(kind: PlacedObject['kind']): SemanticClassType {
  switch (kind) {
    case 'container':
      return 'container'
    case 'fence':
      return 'fence'
    case 'surface':
      return 'surface'
    case 'solarArray':
      return 'solarPanel'
    case 'tree':
    case 'bush':
      return 'vegetation'
    case 'utilityBlock':
      return 'utilityBuilding'
    case 'customModel':
      return 'custom'
    default:
      return 'custom'
  }
}

function base(kind: PlacedObject['kind'], name: string, position: Vec3): Omit<PlacedObject, 'kind' | 'name' | 'id' | 'transform'> & {
  id: Id
  kind: PlacedObject['kind']
  name: string
  transform: PlacedObject['transform']
} {
  return {
    id: createId('obj'),
    kind,
    name,
    transform: { position, rotation: [0, 0, 0], scale: [1, 1, 1] },
    semantic: { classType: semanticForKind(kind) },
    visible: true,
  } as any
}

export function createContainerObject(opts: {
  preset: ContainerPreset
  position: Vec3
  name?: string
  color?: HexColor
  custom?: { widthM: number; depthM: number; heightM: number }
}): PlacedObject {
  const presetDims =
    opts.preset === '10ft'
      ? { widthM: 2.44, depthM: 3.05, heightM: 2.59 }
      : opts.preset === '20ft'
        ? { widthM: 2.44, depthM: 6.06, heightM: 2.59 }
        : opts.preset === '40ft'
          ? { widthM: 2.44, depthM: 12.19, heightM: 2.59 }
          : opts.custom ?? { widthM: 2.44, depthM: 6.06, heightM: 2.59 }

  const o = base('container', opts.name ?? `Container ${opts.preset}`, opts.position)
  return {
    ...o,
    kind: 'container',
    semantic: { classType: 'container', tags: ['bess'] },
    container: { preset: opts.preset, ...presetDims, color: opts.color ?? '#60a5fa' },
  } as PlacedObject
}

export function createSolarArrayObject(position: Vec3): PlacedObject {
  const o = base('solarArray', 'Solar Array', position)
  return {
    ...o,
    kind: 'solarArray',
    semantic: { classType: 'solarPanel' },
    solar: {
      rows: 6,
      cols: 8,
      panelWidthM: 1.1,
      panelDepthM: 1.8,
      gapM: 0.2,
      tiltDeg: 20,
      panelLayoutRotationYDeg: 0,
      color: '#22c55e',
    },
  } as PlacedObject
}

export function createTreeObject(position: Vec3, opts?: { scatteredFromSurfaceId?: Id }): PlacedObject {
  const o = base('tree', 'Tree', position)
  return {
    ...o,
    kind: 'tree',
    semantic: { classType: 'vegetation', tags: ['tree'] },
    vegetation: { radiusM: 1.2, heightM: 6, color: '#22c55e' },
    ...(opts?.scatteredFromSurfaceId ? { scatteredFromSurfaceId: opts.scatteredFromSurfaceId } : {}),
  } as PlacedObject
}

export function createBushObject(position: Vec3, opts?: { scatteredFromSurfaceId?: Id }): PlacedObject {
  const o = base('bush', 'Bush', position)
  return {
    ...o,
    kind: 'bush',
    semantic: { classType: 'vegetation', tags: ['bush'] },
    vegetation: { radiusM: 0.8, heightM: 1.2, color: '#16a34a' },
    ...(opts?.scatteredFromSurfaceId ? { scatteredFromSurfaceId: opts.scatteredFromSurfaceId } : {}),
  } as PlacedObject
}

export function createUtilityBlockObject(position: Vec3, subtype: 'energyHouse' | 'transformer' | 'generic'): PlacedObject {
  const name = subtype === 'energyHouse' ? 'Energy House' : subtype === 'transformer' ? 'Transformer' : 'Infrastructure'
  const o = base('utilityBlock', name, position)
  const dims =
    subtype === 'transformer'
      ? { widthM: 3.0, depthM: 2.2, heightM: 2.2 }
      : subtype === 'energyHouse'
        ? { widthM: 6.0, depthM: 4.0, heightM: 3.2 }
        : { widthM: 4.0, depthM: 4.0, heightM: 2.5 }
  return {
    ...o,
    kind: 'utilityBlock',
    semantic: { classType: subtype === 'transformer' ? 'transformer' : 'utilityBuilding' },
    utility: { ...dims, subtype, color: subtype === 'transformer' ? '#f97316' : subtype === 'energyHouse' ? '#a78bfa' : '#94a3b8' },
  } as PlacedObject
}

export function createCustomModelObject(position: Vec3, assetId: Id, name?: string): PlacedObject {
  const o = base('customModel', name ?? 'Custom Model', position)
  return {
    ...o,
    kind: 'customModel',
    semantic: { classType: 'custom' },
    model: { assetId },
  } as PlacedObject
}


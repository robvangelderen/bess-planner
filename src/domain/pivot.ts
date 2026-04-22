import type { PlacedObject, Vec3 } from '@/types/domain'

/** World Y for `transform.position` on the ground (y=0). Built-ins offset by half-extents; imported models keep the asset’s root pivot (e.g. bottom). */
export function groundPivotY(obj: PlacedObject): number {
  switch (obj.kind) {
    case 'container':
      return obj.container.heightM / 2
    case 'utilityBlock':
      return obj.utility.heightM / 2
    case 'solarArray':
      return 0.03
    case 'tree':
      return obj.vegetation.heightM / 2
    case 'bush':
      return obj.vegetation.radiusM
    case 'customModel':
      // Imported GLB/FBX: use the file’s root pivot (typically bottom on the ground); do not offset Y here.
      return 0
    case 'fence':
      return 0
    case 'surface':
      return 0
    default:
      return 0
  }
}

export function withGroundPivot(position: Vec3, obj: PlacedObject): Vec3 {
  const y = groundPivotY(obj)
  return [position[0], y, position[2]]
}

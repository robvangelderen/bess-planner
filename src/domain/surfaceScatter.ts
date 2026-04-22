import { pointInPolygonXZ, polygonBBoxXZ } from '@/domain/polygon'

/** Upper bound on scatter candidates per surface (performance / GPU memory). Increase spacing if you hit this on huge sites. */
export const SURFACE_SCATTER_MAX_INSTANCES = 24_000

const MAX_INSTANCES = SURFACE_SCATTER_MAX_INSTANCES

/** World-space XZ ring (closed, last point need not duplicate first). */
export function generateScatterXZSamples(
  worldRing: Array<[number, number]>,
  spacingM: number,
  positionJitterM: number,
): Array<[number, number]> {
  const spacing = Math.max(0.15, spacingM)
  const jitter = Math.max(0, positionJitterM)
  const { minX, maxX, minZ, maxZ } = polygonBBoxXZ(worldRing)
  const out: Array<[number, number]> = []
  const j = () => (Math.random() * 2 - 1) * jitter

  for (let gx = minX; gx <= maxX + 1e-6; gx += spacing) {
    for (let gz = minZ; gz <= maxZ + 1e-6; gz += spacing) {
      const x = gx + j()
      const z = gz + j()
      if (pointInPolygonXZ(x, z, worldRing)) {
        out.push([x, z])
        if (out.length >= MAX_INSTANCES) return out
      }
    }
  }
  return out
}

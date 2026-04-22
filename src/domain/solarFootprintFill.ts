import type { FencePath } from '@/types/domain'

/** 2D point-in-polygon (XZ plane: x horizontal, z “vertical” in ray test). */
export function pointInPolygonXz(x: number, z: number, ring: Array<[number, number]>): boolean {
  if (ring.length < 3) return false
  let inside = false
  const n = ring.length
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [xi, zi] = ring[i]!
    const [xj, zj] = ring[j]!
    if ((zi > z) !== (zj > z)) {
      const xInt = xi + ((z - zi) / (zj - zi + Number.EPSILON)) * (xj - xi)
      if (x < xInt) inside = !inside
    }
  }
  return inside
}

function cornersRotatedRect(
  cx: number,
  cz: number,
  halfW: number,
  halfD: number,
  ux: number,
  uz: number,
  vx: number,
  vz: number,
): Array<[number, number]> {
  const corners: Array<[number, number]> = []
  for (const su of [-1, 1] as const) {
    for (const sv of [-1, 1] as const) {
      corners.push([cx + su * halfW * ux + sv * halfD * vx, cz + su * halfW * uz + sv * halfD * vz])
    }
  }
  return corners
}

/** Rotate (x,z) around Y by `rad` (right-hand rule, +Y up). */
export function rotateYRadXz(x: number, z: number, rad: number): [number, number] {
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  return [c * x + s * z, -s * x + c * z]
}

/**
 * Panel centers in object local XZ. Grid axes are rotated by {@link layoutYawRad}
 * (0 = panel width along +X, depth along +Z).
 */
export function computeSolarPanelCentersInFootprint(
  path: FencePath,
  panelWidthM: number,
  panelDepthM: number,
  gapM: number,
  layoutYawRad = 0,
): Array<[number, number]> {
  const ring = path.points
  if (!path.closed || ring.length < 3) return []

  const c = Math.cos(layoutYawRad)
  const s = Math.sin(layoutYawRad)
  const ux = c
  const uz = s
  const vx = -s
  const vz = c

  let minU = Infinity
  let maxU = -Infinity
  let minV = Infinity
  let maxV = -Infinity
  for (const [x, z] of ring) {
    const u = x * ux + z * uz
    const v = x * vx + z * vz
    minU = Math.min(minU, u)
    maxU = Math.max(maxU, u)
    minV = Math.min(minV, v)
    maxV = Math.max(maxV, v)
  }

  const stepU = panelWidthM + gapM
  const stepV = panelDepthM + gapM
  if (stepU <= 1e-6 || stepV <= 1e-6) return []

  const halfW = panelWidthM / 2
  const halfD = panelDepthM / 2
  const centers: Array<[number, number]> = []

  for (let vu = minV + halfD; vu <= maxV - halfD + 1e-9; vu += stepV) {
    for (let uu = minU + halfW; uu <= maxU - halfW + 1e-9; uu += stepU) {
      const cx = uu * ux + vu * vx
      const cz = uu * uz + vu * vz
      const corners = cornersRotatedRect(cx, cz, halfW, halfD, ux, uz, vx, vz)
      if (corners.every(([px, pz]) => pointInPolygonXz(px, pz, ring))) centers.push([cx, cz])
    }
  }

  return centers
}

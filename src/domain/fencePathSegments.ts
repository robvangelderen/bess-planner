export type FencePathSegment = { mid: [number, number]; len: number; yaw: number }

/** Straight runs between polyline vertices (XZ), closed or open path. */
export function buildFencePathSegments(points: Array<[number, number]>, closed: boolean): FencePathSegment[] {
  const segs: FencePathSegment[] = []
  const n = points.length
  const max = closed ? n : n - 1
  for (let i = 0; i < max; i++) {
    const a = points[i]
    const b = points[(i + 1) % n]
    if (!a || !b) continue
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const len = Math.hypot(dx, dz)
    if (len < 1e-4) continue
    const mid: [number, number] = [a[0] + dx / 2, a[1] + dz / 2]
    const yaw = Math.atan2(dx, dz)
    segs.push({ mid, len, yaw })
  }
  return segs
}

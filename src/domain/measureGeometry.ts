/** Ground-plane distance in meters (XZ). */

export function segmentLengthM(a: [number, number], b: [number, number]): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1])
}

/** Sum of consecutive edges; if `closed`, adds edge from last vertex back to first. */
export function polylineLengthM(points: Array<[number, number]>, closed: boolean): number {
  if (points.length < 2) return 0
  let sum = 0
  for (let i = 1; i < points.length; i++) {
    sum += segmentLengthM(points[i - 1]!, points[i]!)
  }
  if (closed) {
    sum += segmentLengthM(points[points.length - 1]!, points[0]!)
  }
  return sum
}

/** Shoelace on XZ as 2D (x, z) → area in m². */
export function polygonAreaSqM(points: Array<[number, number]>): number {
  if (points.length < 3) return 0
  let sum = 0
  const n = points.length
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const [xi, zi] = points[i]!
    const [xj, zj] = points[j]!
    sum += xi * zj - xj * zi
  }
  return Math.abs(sum) * 0.5
}

export function polygonAreaHectares(points: Array<[number, number]>): number {
  return polygonAreaSqM(points) / 10_000
}

/** Open polyline length including rubber segment to `preview`; if `closePreview`, adds closing segment preview→first. */
export function livePathLengthM(
  points: Array<[number, number]>,
  preview: [number, number] | null,
  closePreview: boolean,
): number {
  if (points.length === 0) return 0
  let len = polylineLengthM(points, false)
  if (preview) {
    len += segmentLengthM(points[points.length - 1]!, preview)
    if (closePreview && points.length >= 2) {
      len += segmentLengthM(preview, points[0]!)
    }
  }
  return len
}

/** Ray-cast point-in-polygon on the XZ plane (polygon vertices as [x, z]). */
export function pointInPolygonXZ(x: number, z: number, ring: Array<[number, number]>): boolean {
  if (ring.length < 3) return false
  let inside = false
  const n = ring.length
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [xi, zi] = ring[i]!
    const [xj, zj] = ring[j]!
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-20) + xi
    if (intersect) inside = !inside
  }
  return inside
}

export function polygonBBoxXZ(ring: Array<[number, number]>): { minX: number; maxX: number; minZ: number; maxZ: number } {
  let minX = Infinity
  let maxX = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  for (const [x, z] of ring) {
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minZ = Math.min(minZ, z)
    maxZ = Math.max(maxZ, z)
  }
  return { minX, maxX, minZ, maxZ }
}

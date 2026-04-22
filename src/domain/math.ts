import type { Vec3 } from '@/types/domain'

export const DEG2RAD = Math.PI / 180
export const RAD2DEG = 180 / Math.PI

export function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

export function roundToStep(value: number, step: number) {
  if (step <= 0) return value
  return Math.round(value / step) * step
}

export function snapPositionXZ(position: Vec3, gridSizeM: number): Vec3 {
  const [x, y, z] = position
  if (gridSizeM <= 0) return position
  return [roundToStep(x, gridSizeM), y, roundToStep(z, gridSizeM)]
}

export function snapRotationY(rotation: Vec3, stepDeg: number): Vec3 {
  const [rx, ry, rz] = rotation
  if (stepDeg <= 0) return rotation
  const stepRad = stepDeg * DEG2RAD
  return [rx, roundToStep(ry, stepRad), rz]
}

/** Fence vertices live on XZ; when snap is off, use raw hit coordinates. */
export function resolveFenceVertexXZ(
  x: number,
  z: number,
  gridSizeM: number,
  snapEnabled: boolean,
): [number, number] {
  if (!snapEnabled || gridSizeM <= 0) return [x, z]
  return [roundToStep(x, gridSizeM), roundToStep(z, gridSizeM)]
}


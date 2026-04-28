import * as THREE from 'three'

const EPS = 1e-3

/**
 * Box aligned with axes: width X, height Y, depth Z.
 * UVs are in world meters on each face so with `RepeatWrapping` and repeat (1,1) textures tile every 1m on length and height without stretching.
 */
export function createFencePanelMeterUVGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
  const geom = new THREE.BoxGeometry(width, height, depth)
  applyMeterTiledUVsForAxisBox(geom, width, height, depth)
  return geom
}

function applyMeterTiledUVsForAxisBox(geom: THREE.BufferGeometry, sx: number, sy: number, sz: number) {
  const pos = geom.getAttribute('position') as THREE.BufferAttribute
  const uv = geom.getAttribute('uv') as THREE.BufferAttribute
  const hx = sx / 2
  const hy = sy / 2
  const hz = sz / 2
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    let u = 0
    let v = 0
    if (Math.abs(x - hx) < EPS) {
      u = z + hz
      v = y + hy
    } else if (Math.abs(x + hx) < EPS) {
      u = hz - z
      v = y + hy
    } else if (Math.abs(y - hy) < EPS) {
      u = x + hx
      v = z + hz
    } else if (Math.abs(y + hy) < EPS) {
      u = x + hx
      v = hz - z
    } else if (Math.abs(z - hz) < EPS) {
      u = x + hx
      v = y + hy
    } else if (Math.abs(z + hz) < EPS) {
      u = hx - x
      v = y + hy
    }
    uv.setXY(i, u, v)
  }
  uv.needsUpdate = true
}

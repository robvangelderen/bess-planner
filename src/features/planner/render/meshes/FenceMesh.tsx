import { useMemo } from 'react'
import * as THREE from 'three'
import type { PlacedObject } from '@/types/domain'

type Segment = { mid: [number, number]; len: number; yaw: number }

function buildSegments(points: Array<[number, number]>, closed: boolean): Segment[] {
  const segs: Segment[] = []
  const n = points.length
  const max = closed ? n : n - 1
  for (let i = 0; i < max; i++) {
    const a = points[i]
    const b = points[(i + 1) % n]
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const len = Math.hypot(dx, dz)
    if (len < 1e-4) continue
    const mid: [number, number] = [a[0] + dx / 2, a[1] + dz / 2]
    const yaw = Math.atan2(dx, dz) // rotate around Y; z-forward convention
    segs.push({ mid, len, yaw })
  }
  return segs
}

export function FenceMesh({
  obj,
  selected,
  proxyOnly,
}: {
  obj: PlacedObject
  selected: boolean
  proxyOnly: boolean
}) {
  if (obj.kind !== 'fence') return null
  const { path, heightM, thicknessM, color } = obj.fence

  const segments = useMemo(() => buildSegments(path.points, path.closed), [path.points, path.closed])
  const materialColor = selected && !proxyOnly ? '#fbbf24' : (color ?? '#9ca3af')

  return (
    <group>
      {segments.map((s, idx) => (
        <group key={idx} position={[s.mid[0], heightM / 2, s.mid[1]]} rotation={[0, s.yaw, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[thicknessM, heightM, s.len]} />
            <meshStandardMaterial color={materialColor} roughness={0.9} metalness={0.05} />
          </mesh>
        </group>
      ))}

      {!proxyOnly ? (
        <mesh position={[0, 0.01, 0]} visible={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial />
        </mesh>
      ) : null}
    </group>
  )
}


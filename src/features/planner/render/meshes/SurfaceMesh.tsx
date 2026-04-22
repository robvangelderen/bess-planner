import { useMemo } from 'react'
import * as THREE from 'three'
import type { PlacedObject } from '@/types/domain'
import { SurfaceFoliageInstanced } from '@/features/planner/render/meshes/SurfaceFoliageInstanced'

export function SurfaceMesh({
  obj,
  selected,
  proxyOnly,
}: {
  obj: PlacedObject
  selected: boolean
  proxyOnly: boolean
}) {
  if (obj.kind !== 'surface') return null
  const { path, color, opacity } = obj.surface
  const fillColor = selected && !proxyOnly ? '#fbbf24' : (color ?? '#4ade80')
  const fillOpacity = opacity ?? 0.35

  const shape = useMemo(() => {
    const pts = path.points
    if (pts.length < 3) return null
    const s = new THREE.Shape()
    const [x0, z0] = pts[0]!
    s.moveTo(x0, z0)
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i]!
      s.lineTo(x, z)
    }
    s.closePath()
    return s
  }, [path.points])

  if (!shape) return null

  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial
          color={fillColor}
          transparent
          opacity={fillOpacity}
          roughness={0.95}
          metalness={0}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {!proxyOnly ? (
        <>
          <SurfaceFoliageInstanced obj={obj} />
          <mesh position={[0, 0.01, 0]} visible={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial />
          </mesh>
        </>
      ) : null}
    </group>
  )
}

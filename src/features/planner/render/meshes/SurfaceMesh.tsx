import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { PlacedObject } from '@/types/domain'
import { SurfaceFoliageInstanced } from '@/features/planner/render/meshes/SurfaceFoliageInstanced'

type SurfaceObj = Extract<PlacedObject, { kind: 'surface' }>

export function SurfaceMesh(props: { obj: PlacedObject; selected: boolean; proxyOnly: boolean }) {
  if (props.obj.kind !== 'surface') return null
  return <SurfaceMeshImpl {...props} obj={props.obj} />
}

function SurfaceMeshImpl({ obj, selected, proxyOnly }: { obj: SurfaceObj; selected: boolean; proxyOnly: boolean }) {
  const { path, color, opacity, extrudeDepthM = 0 } = obj.surface
  const fillColor = color ?? '#4ade80'
  const fillOpacity = opacity ?? 0.35
  const depth = Math.max(0, extrudeDepthM)
  const extruded = depth > 1e-5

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

  const fillGeometry = useMemo(() => {
    if (!shape) return null
    if (extruded) {
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
      g.rotateX(Math.PI / 2)
      return g
    }
    return new THREE.ShapeGeometry(shape)
  }, [shape, depth, extruded])

  const edgeGeometry = useMemo(() => {
    if (!shape) return null
    if (extruded) {
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
      g.rotateX(Math.PI / 2)
      return new THREE.EdgesGeometry(g)
    }
    const flat = new THREE.ShapeGeometry(shape)
    return new THREE.EdgesGeometry(flat)
  }, [shape, depth, extruded])

  useEffect(
    () => () => {
      fillGeometry?.dispose()
      edgeGeometry?.dispose()
    },
    [fillGeometry, edgeGeometry],
  )

  if (!shape || !fillGeometry) return null

  return (
    <group>
      <mesh
        rotation={extruded ? [0, 0, 0] : [Math.PI / 2, 0, 0]}
        position={[0, 0.02, 0]}
        receiveShadow
        geometry={fillGeometry}
      >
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

      {selected && !proxyOnly && edgeGeometry ? (
        <lineSegments
          rotation={extruded ? [0, 0, 0] : [Math.PI / 2, 0, 0]}
          position={[0, 0.025, 0]}
          geometry={edgeGeometry}
        >
          <lineBasicMaterial color="#fbbf24" transparent opacity={0.9} />
        </lineSegments>
      ) : null}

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

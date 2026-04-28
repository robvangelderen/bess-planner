import { useMemo } from 'react'
import * as THREE from 'three'
import type { PlacedObject } from '@/types/domain'

export function VegetationMesh({
  obj,
  selected,
  proxyOnly,
}: {
  obj: PlacedObject
  selected: boolean
  proxyOnly: boolean
}) {
  if (obj.kind !== 'tree' && obj.kind !== 'bush') return null
  if (obj.scatteredFromSurfaceId) return null
  if (obj.kind === 'bush') return <BushMesh obj={obj as PlacedObject & { kind: 'bush' }} selected={selected} proxyOnly={proxyOnly} />
  return <TreeMesh obj={obj as PlacedObject & { kind: 'tree' }} selected={selected} proxyOnly={proxyOnly} />
}

function BushMesh({
  obj,
  selected,
  proxyOnly,
}: {
  obj: PlacedObject & { kind: 'bush' }
  selected: boolean
  proxyOnly: boolean
}) {
  const { radiusM, color } = obj.vegetation
  const foliageColor = color ?? '#16a34a'
  const bushGeom = useMemo(() => new THREE.SphereGeometry(radiusM, 14, 10), [radiusM])
  const bushEdges = useMemo(() => new THREE.EdgesGeometry(bushGeom), [bushGeom])

  return (
    <group>
      <mesh castShadow receiveShadow geometry={bushGeom}>
        <meshStandardMaterial color={foliageColor} roughness={0.95} />
      </mesh>
      {selected && !proxyOnly ? (
        <lineSegments geometry={bushEdges}>
          <lineBasicMaterial color="#fbbf24" transparent opacity={0.9} />
        </lineSegments>
      ) : null}
    </group>
  )
}

function TreeMesh({
  obj,
  selected,
  proxyOnly,
}: {
  obj: PlacedObject & { kind: 'tree' }
  selected: boolean
  proxyOnly: boolean
}) {
  const { heightM, radiusM, color } = obj.vegetation
  const foliageColor = color ?? '#22c55e'
  const trunkH = Math.max(0.2, heightM * 0.35)
  const canopyH = Math.max(0.2, heightM - trunkH)
  const trunkGeom = useMemo(
    () => new THREE.CylinderGeometry(radiusM * 0.15, radiusM * 0.2, trunkH, 10),
    [radiusM, trunkH],
  )
  const canopyGeom = useMemo(() => new THREE.ConeGeometry(radiusM, canopyH, 12), [radiusM, canopyH])
  const trunkEdges = useMemo(() => new THREE.EdgesGeometry(trunkGeom), [trunkGeom])
  const canopyEdges = useMemo(() => new THREE.EdgesGeometry(canopyGeom), [canopyGeom])

  return (
    <group position={[0, -heightM / 2, 0]}>
      <mesh position={[0, trunkH / 2, 0]} castShadow receiveShadow geometry={trunkGeom}>
        <meshStandardMaterial color="#7c2d12" roughness={1} />
      </mesh>
      <mesh position={[0, trunkH + canopyH / 2, 0]} castShadow receiveShadow geometry={canopyGeom}>
        <meshStandardMaterial color={foliageColor} roughness={0.95} />
      </mesh>
      {selected && !proxyOnly ? (
        <>
          <lineSegments position={[0, trunkH / 2, 0]} geometry={trunkEdges}>
            <lineBasicMaterial color="#fbbf24" transparent opacity={0.85} />
          </lineSegments>
          <lineSegments position={[0, trunkH + canopyH / 2, 0]} geometry={canopyEdges}>
            <lineBasicMaterial color="#fbbf24" transparent opacity={0.85} />
          </lineSegments>
        </>
      ) : null}
    </group>
  )
}

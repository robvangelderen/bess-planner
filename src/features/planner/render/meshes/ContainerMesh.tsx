import { useMemo } from 'react'
import * as THREE from 'three'
import type { PlacedObject } from '@/types/domain'

export function ContainerMesh({
  obj,
  selected,
  proxyOnly,
}: {
  obj: PlacedObject
  selected: boolean
  proxyOnly: boolean
}) {
  if (obj.kind !== 'container') return null
  const { widthM, depthM, heightM, color } = obj.container

  const geom = useMemo(() => new THREE.BoxGeometry(widthM, heightM, depthM), [widthM, heightM, depthM])
  const edgeGeom = useMemo(() => new THREE.EdgesGeometry(geom), [geom])

  // Geometry centered on the object pivot (pivot Y = height/2 in world so the box sits on the ground).
  return (
    <group>
      <mesh geometry={geom} castShadow receiveShadow>
        <meshStandardMaterial color={color ?? '#60a5fa'} roughness={0.8} metalness={0.1} />
      </mesh>
      {selected && !proxyOnly ? (
        <lineSegments geometry={edgeGeom}>
          <lineBasicMaterial color="#fbbf24" linewidth={1} />
        </lineSegments>
      ) : null}
    </group>
  )
}


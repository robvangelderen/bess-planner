import { useMemo } from 'react'
import * as THREE from 'three'
import type { PlacedObject } from '@/types/domain'

type ContainerObj = Extract<PlacedObject, { kind: 'container' }>

export function ContainerMesh(props: { obj: PlacedObject; selected: boolean; proxyOnly: boolean }) {
  if (props.obj.kind !== 'container') return null
  return <ContainerMeshImpl {...props} obj={props.obj} />
}

function ContainerMeshImpl({ obj, selected, proxyOnly }: { obj: ContainerObj; selected: boolean; proxyOnly: boolean }) {
  const { widthM, depthM, heightM, color } = obj.container

  const geom = useMemo(() => new THREE.BoxGeometry(widthM, heightM, depthM), [widthM, heightM, depthM])
  const edgeGeom = useMemo(() => new THREE.EdgesGeometry(geom), [geom])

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

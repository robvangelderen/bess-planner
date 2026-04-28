import { useMemo } from 'react'
import * as THREE from 'three'
import type { PlacedObject } from '@/types/domain'

type UtilityObj = Extract<PlacedObject, { kind: 'utilityBlock' }>

export function UtilityBlockMesh(props: { obj: PlacedObject; selected: boolean; proxyOnly: boolean }) {
  if (props.obj.kind !== 'utilityBlock') return null
  return <UtilityBlockMeshImpl {...props} obj={props.obj} />
}

function UtilityBlockMeshImpl({ obj, selected, proxyOnly }: { obj: UtilityObj; selected: boolean; proxyOnly: boolean }) {
  const { widthM, depthM, heightM, color, subtype } = obj.utility
  const base = subtype === 'transformer' ? '#f97316' : subtype === 'energyHouse' ? '#a78bfa' : '#94a3b8'
  const fill = color ?? base
  const geom = useMemo(() => new THREE.BoxGeometry(widthM, heightM, depthM), [widthM, heightM, depthM])
  const edgeGeom = useMemo(() => new THREE.EdgesGeometry(geom), [geom])

  return (
    <group>
      <mesh castShadow receiveShadow geometry={geom}>
        <meshStandardMaterial color={fill} roughness={0.85} metalness={0.1} />
      </mesh>
      {selected && !proxyOnly ? (
        <lineSegments geometry={edgeGeom}>
          <lineBasicMaterial color="#fbbf24" transparent opacity={0.9} />
        </lineSegments>
      ) : null}
    </group>
  )
}

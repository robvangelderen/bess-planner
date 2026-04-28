import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { PlacedObject } from '@/types/domain'
import { buildFencePathSegments } from '@/domain/fencePathSegments'
import { createFencePanelMeterUVGeometry } from '@/features/planner/render/meshes/fencePanelMeterUVGeometry'
import { useFenceOptionalTextures } from '@/features/planner/materials/useFenceOptionalTextures'

type FenceObj = Extract<PlacedObject, { kind: 'fence' }>

export function FenceMesh(props: { obj: PlacedObject; selected: boolean; proxyOnly: boolean }) {
  if (props.obj.kind !== 'fence') return null
  return <FenceMeshImpl {...props} obj={props.obj} />
}

function FenceMeshImpl({ obj, selected, proxyOnly }: { obj: FenceObj; selected: boolean; proxyOnly: boolean }) {
  const { path, heightM, thicknessM, color, showTexture } = obj.fence
  const useTexture = showTexture !== false
  const { diffuseMap, opacityMap } = useFenceOptionalTextures()

  const segments = useMemo(() => buildFencePathSegments(path.points, path.closed), [path.points, path.closed])

  const panelGeometries = useMemo(
    () => segments.map((s) => createFencePanelMeterUVGeometry(thicknessM, heightM, s.len)),
    [segments, thicknessM, heightM],
  )

  useEffect(
    () => () => {
      for (const g of panelGeometries) g.dispose()
    },
    [panelGeometries],
  )

  const material = useMemo(() => {
    const baseColor = color ?? '#9ca3af'
    const map = useTexture ? diffuseMap ?? undefined : undefined
    const alphaMap = useTexture ? opacityMap ?? undefined : undefined
    const hasOpacity = useTexture && Boolean(opacityMap)
    return new THREE.MeshStandardMaterial({
      color: map ? '#ffffff' : baseColor,
      map,
      alphaMap,
      transparent: hasOpacity,
      alphaTest: hasOpacity ? 0.35 : 0,
      roughness: 0.9,
      metalness: 0.05,
    })
  }, [color, diffuseMap, opacityMap, useTexture])

  useEffect(() => () => material.dispose(), [material])

  const edgeGeometries = useMemo(() => panelGeometries.map((g) => new THREE.EdgesGeometry(g)), [panelGeometries])
  useEffect(
    () => () => {
      for (const eg of edgeGeometries) eg.dispose()
    },
    [edgeGeometries],
  )

  return (
    <group>
      {segments.map((s, idx) => (
        <group key={`${idx}-${s.len}`} position={[s.mid[0], heightM / 2, s.mid[1]]} rotation={[0, s.yaw, 0]}>
          <mesh castShadow receiveShadow geometry={panelGeometries[idx]} material={material} />
          {selected && !proxyOnly && edgeGeometries[idx] ? (
            <lineSegments geometry={edgeGeometries[idx]}>
              <lineBasicMaterial color="#fbbf24" transparent opacity={0.95} depthTest />
            </lineSegments>
          ) : null}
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

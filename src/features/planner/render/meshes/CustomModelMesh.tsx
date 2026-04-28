import { Suspense, useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { useFBX, useGLTF } from '@react-three/drei'
import type { HexColor, PlacedObject } from '@/types/domain'
import { useAssetUrl } from '@/loaders/assetUrl'
import { useAppStore } from '@/store/store'
import { SelectionBoxHelper } from '@/features/planner/render/SelectionBoxHelper'

type CustomObj = Extract<PlacedObject, { kind: 'customModel' }>

function disposeMaterial(m: THREE.Material | THREE.Material[] | undefined) {
  if (!m) return
  if (Array.isArray(m)) for (const x of m) x.dispose()
  else m.dispose()
}

function disposeClonedRoot(root: THREE.Object3D) {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose()
      disposeMaterial(child.material)
    }
  })
}

function applySolidPaint(root: THREE.Object3D, hex: HexColor) {
  const color = new THREE.Color(hex)
  root.traverse((ch) => {
    if (ch instanceof THREE.Mesh) {
      disposeMaterial(ch.material)
      ch.material = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.82,
        metalness: 0.05,
      })
    }
  })
}

function CustomModelFallbackBox({
  showTexture,
  solidColor,
  selected,
  proxyOnly,
}: {
  showTexture: boolean
  solidColor: HexColor
  selected: boolean
  proxyOnly: boolean
}) {
  const geom = useMemo(() => new THREE.BoxGeometry(1, 1, 1), [])
  const edgeGeom = useMemo(() => new THREE.EdgesGeometry(geom), [geom])
  return (
    <group>
      <mesh castShadow receiveShadow geometry={geom}>
        <meshStandardMaterial color={!showTexture ? solidColor : '#60a5fa'} roughness={0.9} />
      </mesh>
      {selected && !proxyOnly ? (
        <lineSegments geometry={edgeGeom}>
          <lineBasicMaterial color="#fbbf24" transparent opacity={0.9} />
        </lineSegments>
      ) : null}
    </group>
  )
}

export function CustomModelMesh(props: { obj: PlacedObject; selected: boolean; proxyOnly: boolean }) {
  if (props.obj.kind !== 'customModel') return null
  return <CustomModelMeshImpl {...props} obj={props.obj} />
}

function CustomModelMeshImpl({ obj, selected, proxyOnly }: { obj: CustomObj; selected: boolean; proxyOnly: boolean }) {
  const url = useAssetUrl(obj.model.assetId)
  const asset = useAppStore((s) => s.project.assets[obj.model.assetId])
  const showTexture = obj.model.showTexture !== false
  const solidColor: HexColor = obj.model.displayColor ?? ('#94a3b8' as HexColor)

  if (!url) {
    return <CustomModelFallbackBox showTexture={showTexture} solidColor={solidColor} selected={selected} proxyOnly={proxyOnly} />
  }

  return (
    <Suspense
      fallback={
        <group>
          <mesh>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>
      }
    >
      {asset?.type === 'fbx' ? (
        <LoadedFBX url={url} showTexture={showTexture} solidColor={solidColor} selected={selected} proxyOnly={proxyOnly} />
      ) : (
        <LoadedGLTF url={url} showTexture={showTexture} solidColor={solidColor} selected={selected} proxyOnly={proxyOnly} />
      )}
    </Suspense>
  )
}

function LoadedGLTF({
  url,
  showTexture,
  solidColor,
  selected,
  proxyOnly,
}: {
  url: string
  showTexture: boolean
  solidColor: HexColor
  selected: boolean
  proxyOnly: boolean
}) {
  const gltf = useGLTF(url, true)
  const [root, setRoot] = useState<THREE.Group | null>(null)
  const scene = useMemo(() => {
    const s = gltf.scene.clone(true)
    if (!showTexture) applySolidPaint(s, solidColor)
    return s
  }, [gltf.scene, showTexture, solidColor])
  useEffect(() => () => disposeClonedRoot(scene), [scene])
  return (
    <group ref={setRoot}>
      <primitive object={scene} />
      <SelectionBoxHelper root={root} enabled={Boolean(selected && !proxyOnly)} />
    </group>
  )
}

function LoadedFBX({
  url,
  showTexture,
  solidColor,
  selected,
  proxyOnly,
}: {
  url: string
  showTexture: boolean
  solidColor: HexColor
  selected: boolean
  proxyOnly: boolean
}) {
  const source = useFBX(url)
  const [root, setRoot] = useState<THREE.Group | null>(null)
  const rootObj = useMemo(() => {
    const s = source.clone(true)
    if (!showTexture) applySolidPaint(s, solidColor)
    return s
  }, [source, showTexture, solidColor])
  useEffect(() => () => disposeClonedRoot(rootObj), [rootObj])
  return (
    <group ref={setRoot}>
      <primitive object={rootObj} />
      <SelectionBoxHelper root={root} enabled={Boolean(selected && !proxyOnly)} />
    </group>
  )
}

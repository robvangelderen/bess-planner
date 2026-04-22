import { Suspense, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFBX, useGLTF } from '@react-three/drei'
import type { HexColor, PlacedObject } from '@/types/domain'
import { useAssetUrl } from '@/loaders/assetUrl'
import { useAppStore } from '@/store/store'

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

export function CustomModelMesh({
  obj,
  selected,
  proxyOnly,
}: {
  obj: PlacedObject
  selected: boolean
  proxyOnly: boolean
}) {
  if (obj.kind !== 'customModel') return null
  const url = useAssetUrl(obj.model.assetId)
  const asset = useAppStore((s) => s.project.assets[obj.model.assetId])
  const showTexture = obj.model.showTexture !== false
  const solidColor: HexColor = obj.model.displayColor ?? ('#94a3b8' as HexColor)

  if (!url) {
    return (
      <group>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={!showTexture ? solidColor : selected && !proxyOnly ? '#fbbf24' : '#60a5fa'} roughness={0.9} />
        </mesh>
      </group>
    )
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
        <LoadedFBX url={url} showTexture={showTexture} solidColor={solidColor} />
      ) : (
        <LoadedGLTF url={url} showTexture={showTexture} solidColor={solidColor} />
      )}
    </Suspense>
  )
}

function LoadedGLTF({
  url,
  showTexture,
  solidColor,
}: {
  url: string
  showTexture: boolean
  solidColor: HexColor
}) {
  const gltf = useGLTF(url, true)
  const scene = useMemo(() => {
    const s = gltf.scene.clone(true)
    if (!showTexture) applySolidPaint(s, solidColor)
    return s
  }, [gltf.scene, showTexture, solidColor])
  useEffect(() => () => disposeClonedRoot(scene), [scene])
  return (
    <group>
      <primitive object={scene} />
    </group>
  )
}

function LoadedFBX({
  url,
  showTexture,
  solidColor,
}: {
  url: string
  showTexture: boolean
  solidColor: HexColor
}) {
  const source = useFBX(url)
  const root = useMemo(() => {
    const s = source.clone(true)
    if (!showTexture) applySolidPaint(s, solidColor)
    return s
  }, [source, showTexture, solidColor])
  useEffect(() => () => disposeClonedRoot(root), [root])
  return (
    <group>
      <primitive object={root} />
    </group>
  )
}

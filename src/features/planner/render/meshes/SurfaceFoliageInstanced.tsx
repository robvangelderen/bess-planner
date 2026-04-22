import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { PlacedObject, SurfaceScatterInstance } from '@/types/domain'

const TREE_H = 6
const TREE_R = 1.2
const BUSH_R = 0.8

function buildTreeGeometry() {
  const trunkH = Math.max(0.2, TREE_H * 0.35)
  const canopyH = Math.max(0.2, TREE_H - trunkH)
  const cyl = new THREE.CylinderGeometry(TREE_R * 0.15, TREE_R * 0.2, trunkH, 10)
  cyl.translate(0, trunkH / 2, 0)
  const cone = new THREE.ConeGeometry(TREE_R, canopyH, 12)
  cone.translate(0, trunkH + canopyH / 2, 0)
  const merged = mergeGeometries([cyl, cone], false)
  cyl.dispose()
  cone.dispose()
  return merged ?? new THREE.BoxGeometry(0.5, TREE_H, 0.5)
}

const m4 = new THREE.Matrix4()
const vPos = new THREE.Vector3()
const quat = new THREE.Quaternion()
const scale = new THREE.Vector3(1, 1, 1)
const yAxis = new THREE.Vector3(0, 1, 0)

function writeMatrices(mesh: THREE.InstancedMesh, list: SurfaceScatterInstance[]) {
  const n = list.length
  mesh.count = n
  for (let i = 0; i < n; i++) {
    const inst = list[i]!
    vPos.set(inst.position[0], inst.position[1], inst.position[2])
    quat.setFromAxisAngle(yAxis, inst.rotationY)
    m4.compose(vPos, quat, scale)
    mesh.setMatrixAt(i, m4)
  }
  mesh.instanceMatrix.needsUpdate = true
}

export function SurfaceFoliageInstanced({ obj }: { obj: PlacedObject }) {
  if (obj.kind !== 'surface') return null
  const show = obj.surface.showScatterFoliage !== false
  const instances = obj.surface.scatterInstances ?? []
  const trees = useMemo(() => instances.filter((i) => i.kind === 'tree'), [instances])
  const bushes = useMemo(() => instances.filter((i) => i.kind === 'bush'), [instances])

  const treeGeom = useMemo(() => buildTreeGeometry(), [])
  const bushGeom = useMemo(() => new THREE.SphereGeometry(BUSH_R, 10, 8), [])
  const treeMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.95, metalness: 0 }),
    [],
  )
  const bushMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.95, metalness: 0 }),
    [],
  )

  const treeRef = useRef<THREE.InstancedMesh>(null)
  const bushRef = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const m = treeRef.current
    if (m && trees.length > 0) writeMatrices(m, trees)
  }, [trees, show])

  useLayoutEffect(() => {
    const m = bushRef.current
    if (m && bushes.length > 0) writeMatrices(m, bushes)
  }, [bushes, show])

  if (instances.length === 0) return null

  return (
    <group visible={show}>
      {trees.length > 0 ? (
        <instancedMesh
          key={`tr-${trees.length}`}
          ref={treeRef}
          args={[treeGeom, treeMat, trees.length]}
          frustumCulled={false}
        />
      ) : null}
      {bushes.length > 0 ? (
        <instancedMesh
          key={`bu-${bushes.length}`}
          ref={bushRef}
          args={[bushGeom, bushMat, bushes.length]}
          frustumCulled={false}
        />
      ) : null}
    </group>
  )
}

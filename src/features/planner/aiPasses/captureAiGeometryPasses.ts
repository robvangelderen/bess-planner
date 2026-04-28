import * as THREE from 'three'
import {
  BESS_AI_GEOMETRY_ROLE,
  BESS_AI_PASS_EXCLUDE,
  BESS_SELECTABLE_ID,
  type BessAiGeometryRole,
} from '@/features/planner/aiPasses/plannerUserData'

export type AiGeometryPassBundle = {
  beauty: string
  depth: string
  objectId: string
  objectMask: string
  normals: string
}

type MatTarget = {
  object: THREE.Object3D
  getMaterial: () => THREE.Material | THREE.Material[]
  setMaterial: (m: THREE.Material | THREE.Material[]) => void
}

type BackupRow = MatTarget & { original: THREE.Material | THREE.Material[] }

function placedObjectIdFromNode(o: THREE.Object3D): string | null {
  let x: THREE.Object3D | null = o
  while (x) {
    const id = (x.userData as Record<string, unknown>)[BESS_SELECTABLE_ID]
    if (typeof id === 'string' && id.length > 0) return id
    x = x.parent
  }
  return null
}

function geometryRoleFromNode(o: THREE.Object3D): BessAiGeometryRole | null {
  let x: THREE.Object3D | null = o
  while (x) {
    const r = (x.userData as Record<string, unknown>)[BESS_AI_GEOMETRY_ROLE]
    if (r === 'ground' || r === 'grid' || r === 'interaction') return r
    x = x.parent
  }
  return null
}

function isExcludedSubtree(o: THREE.Object3D): boolean {
  let x: THREE.Object3D | null = o
  while (x) {
    if ((x.userData as Record<string, unknown>)[BESS_AI_PASS_EXCLUDE] === true) return true
    x = x.parent
  }
  return false
}

function isTransformControlsSubtree(o: THREE.Object3D): boolean {
  let p: THREE.Object3D | null = o
  while (p) {
    if (p.type === 'TransformControls') return true
    const anyP = p as { isTransformControls?: boolean }
    if (anyP.isTransformControls === true) return true
    p = p.parent
  }
  return false
}

function isBoxHelper(o: THREE.Object3D): boolean {
  return o instanceof THREE.BoxHelper || o.constructor.name === 'BoxHelper'
}

function collectMaterialTargets(root: THREE.Object3D): MatTarget[] {
  const out: MatTarget[] = []
  root.traverse((o) => {
    if (isExcludedSubtree(o) || isTransformControlsSubtree(o) || isBoxHelper(o)) return
    if ((o as THREE.Mesh).isMesh) {
      const mesh = o as THREE.Mesh
      out.push({
        object: o,
        getMaterial: () => mesh.material,
        setMaterial: (m) => {
          mesh.material = m
        },
      })
      return
    }
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) {
      const mesh = o as THREE.SkinnedMesh
      out.push({
        object: o,
        getMaterial: () => mesh.material,
        setMaterial: (m) => {
          mesh.material = m
        },
      })
      return
    }
    if ((o as THREE.InstancedMesh).isInstancedMesh) {
      const mesh = o as THREE.InstancedMesh
      out.push({
        object: o,
        getMaterial: () => mesh.material,
        setMaterial: (m) => {
          mesh.material = m
        },
      })
      return
    }
    if ((o as THREE.Line).isLine || (o as THREE.LineSegments).isLineSegments) {
      const line = o as THREE.Line
      out.push({
        object: o,
        getMaterial: () => line.material as THREE.Material | THREE.Material[],
        setMaterial: (m) => {
          line.material = m as THREE.Material | THREE.Material[]
        },
      })
    }
  })
  return out
}

function disposeMaterialList(list: THREE.Material[]) {
  for (const x of list) x.dispose()
}

function idToDistinctColor(id: string): THREE.Color {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  const hue = ((h >>> 0) % 360) / 360
  const sat = 0.62 + ((h >>> 8) % 20) / 100
  const light = 0.42 + ((h >>> 16) % 18) / 100
  return new THREE.Color().setHSL(hue, sat, light)
}

function setTargetsMaterials(
  targets: MatTarget[],
  factory: (o: THREE.Object3D) => THREE.Material | THREE.Material[],
): THREE.Material[] {
  const disposable: THREE.Material[] = []
  for (const t of targets) {
    const next = factory(t.object)
    if (Array.isArray(next)) {
      disposable.push(...next)
      t.setMaterial(next)
    } else {
      disposable.push(next)
      t.setMaterial(next)
    }
  }
  return disposable
}

function backupTargets(targets: MatTarget[]): BackupRow[] {
  return targets.map((t) => ({
    ...t,
    original: t.getMaterial(),
  }))
}

function restoreTargets(backups: BackupRow[]) {
  for (const b of backups) {
    b.setMaterial(b.original)
  }
}

function captureFrame(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  format: 'png' | 'jpeg',
): string {
  const prevRt = gl.getRenderTarget()
  gl.setRenderTarget(null)
  gl.render(scene, camera)
  gl.setRenderTarget(prevRt)
  return format === 'jpeg' ? gl.domElement.toDataURL('image/jpeg', 0.92) : gl.domElement.toDataURL('image/png')
}

function pushVisibilityStack(scene: THREE.Scene): Map<THREE.Object3D, boolean> {
  const map = new Map<THREE.Object3D, boolean>()
  scene.traverse((o) => {
    if (isExcludedSubtree(o) || isTransformControlsSubtree(o) || isBoxHelper(o)) {
      map.set(o, o.visible)
      o.visible = false
    }
  })
  return map
}

function popVisibilityStack(map: Map<THREE.Object3D, boolean>) {
  map.forEach((v, o) => {
    o.visible = v
  })
}

/**
 * Renders structured matte / depth passes from the same camera as the current beauty frame.
 * Temporarily swaps materials; restores scene afterward.
 */
export function captureAiGeometryPasses(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  format: 'png' | 'jpeg' = 'png',
): AiGeometryPassBundle {
  const targets = collectMaterialTargets(scene)
  const backups = backupTargets(targets)
  const visStack = pushVisibilityStack(scene)
  const prevBg = scene.background

  let lastPassMaterials: THREE.Material[] = []

  try {
    const beauty = captureFrame(gl, scene, camera, format)

    scene.background = new THREE.Color(0x0a0a0a)

    const runPass = (apply: () => THREE.Material[]) => {
      restoreTargets(backups)
      disposeMaterialList(lastPassMaterials)
      lastPassMaterials = []
      lastPassMaterials = apply()
      return captureFrame(gl, scene, camera, format)
    }

    const gridKeyColor = new THREE.Color(0x1a1030)
    const groundKeyColor = new THREE.Color(0x050508)

    const depth = runPass(() =>
      setTargetsMaterials(targets, (obj) => {
        if ((obj as THREE.Line).isLine || (obj as THREE.LineSegments).isLineSegments) {
          return new THREE.LineBasicMaterial({ color: 0x666666 })
        }
        const skinned = (obj as THREE.SkinnedMesh).isSkinnedMesh === true
        const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking })
        ;(dm as THREE.MeshDepthMaterial & { skinning: boolean }).skinning = skinned
        return dm
      }),
    )

    const objectId = runPass(() =>
      setTargetsMaterials(targets, (obj) => {
        const pid = placedObjectIdFromNode(obj)
        if (pid) {
          const c = idToDistinctColor(pid)
          return new THREE.MeshBasicMaterial({ color: c })
        }
        const role = geometryRoleFromNode(obj)
        if (role === 'grid') return new THREE.MeshBasicMaterial({ color: gridKeyColor })
        if (role === 'ground' || role === 'interaction')
          return new THREE.MeshBasicMaterial({ color: groundKeyColor })
        return new THREE.MeshBasicMaterial({ color: 0x080808 })
      }),
    )

    const objectMask = runPass(() =>
      setTargetsMaterials(targets, (obj) => {
        const pid = placedObjectIdFromNode(obj)
        if (pid) return new THREE.MeshBasicMaterial({ color: 0xffffff })
        return new THREE.MeshBasicMaterial({ color: 0x000000 })
      }),
    )

    const normals = runPass(() =>
      setTargetsMaterials(targets, (obj) => {
        if ((obj as THREE.Line).isLine || (obj as THREE.LineSegments).isLineSegments) {
          return new THREE.LineBasicMaterial({ color: 0x7f7f7f })
        }
        return new THREE.MeshNormalMaterial({ flatShading: false })
      }),
    )

    restoreTargets(backups)
    disposeMaterialList(lastPassMaterials)
    lastPassMaterials = []

    scene.background = prevBg
    popVisibilityStack(visStack)
    gl.setRenderTarget(null)
    gl.render(scene, camera)

    return { beauty, depth, objectId, objectMask, normals }
  } catch (e) {
    restoreTargets(backups)
    disposeMaterialList(lastPassMaterials)
    lastPassMaterials = []
    scene.background = prevBg
    popVisibilityStack(visStack)
    gl.setRenderTarget(null)
    gl.render(scene, camera)
    throw e
  }
}

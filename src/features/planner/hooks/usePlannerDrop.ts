import { create } from 'zustand'
import * as THREE from 'three'
import { getDragPayload } from '@/features/library/dragPayload'
import { useAppStore } from '@/store/store'
import { folderModelAssetId } from '@/domain/folderModelAssetId'
import { createBushObject, createContainerObject, createCustomModelObject, createSolarArrayObject, createTreeObject, createUtilityBlockObject } from '@/domain/objectFactories'
import { withGroundPivot } from '@/domain/pivot'

type CameraSize = { width: number; height: number }

type DropState = {
  bindToDom: (el: HTMLElement, getCtx: () => { camera: THREE.Camera; size: CameraSize }) => void
  unbind: () => void
}

function clientToWorldOnGround(opts: { clientX: number; clientY: number; dom: HTMLElement; camera: THREE.Camera; size: CameraSize }) {
  const rect = opts.dom.getBoundingClientRect()
  const x = ((opts.clientX - rect.left) / rect.width) * 2 - 1
  const y = -(((opts.clientY - rect.top) / rect.height) * 2 - 1)
  opts.camera.updateMatrixWorld()
  const cam = opts.camera as THREE.Camera & { updateProjectionMatrix?: () => void }
  cam.updateProjectionMatrix?.()
  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(new THREE.Vector2(x, y), opts.camera)
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const hit = new THREE.Vector3()
  const ok = raycaster.ray.intersectPlane(plane, hit)
  if (!ok) return null
  return hit
}

function createObjectForPayload(payload: ReturnType<typeof getDragPayload>, position: THREE.Vector3) {
  if (!payload) return null
  const store = useAppStore.getState()
  const snapped = store.applySnappingToTransform({
    position: [position.x, 0, position.z],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  })
  const p = snapped.position

  if (payload.kind === 'uploaded') {
    return createCustomModelObject(p, payload.assetId)
  }

  if (payload.kind === 'folderModel') {
    const assetId = folderModelAssetId(payload.fileName)
    const now = Date.now()
    store.upsertAsset(
      assetId,
      {
        id: assetId,
        name: payload.displayName,
        type: payload.format,
        source: { kind: 'url', url: payload.url },
        createdAt: now,
        updatedAt: now,
        meta: { originalFileName: payload.fileName },
      },
      { commit: true },
    )
    return createCustomModelObject(p, assetId, payload.displayName)
  }

  switch (payload.key) {
    case 'container_10ft':
      return createContainerObject({ preset: '10ft', position: p })
    case 'container_20ft':
      return createContainerObject({ preset: '20ft', position: p })
    case 'container_40ft':
      return createContainerObject({ preset: '40ft', position: p })
    case 'container_custom':
      return createContainerObject({ preset: 'custom', position: p, custom: { widthM: 2.6, depthM: 7.0, heightM: 2.8 }, name: 'Custom Container' })
    case 'solar_array':
      return createSolarArrayObject(p)
    case 'tree':
      return createTreeObject(p)
    case 'bush':
      return createBushObject(p)
    case 'energy_house':
      return createUtilityBlockObject(p, 'energyHouse')
    case 'transformer':
      return createUtilityBlockObject(p, 'transformer')
    case 'infrastructure':
      return createUtilityBlockObject(p, 'generic')
    default:
      return null
  }
}

export const usePlannerDrop = create<DropState>(() => {
  let cleanup: (() => void) | null = null
  return {
    bindToDom: (el, getCtx) => {
      cleanup?.()
      const onDragOver = (e: DragEvent) => {
        e.preventDefault()
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
      }
      const onDrop = (e: DragEvent) => {
        e.preventDefault()
        if (!e.dataTransfer) return
        const payload = getDragPayload(e.dataTransfer)
        const ctx = getCtx()
        const hit = clientToWorldOnGround({ clientX: e.clientX, clientY: e.clientY, dom: el, camera: ctx.camera, size: ctx.size })
        if (!hit) return
        const obj = createObjectForPayload(payload, hit)
        if (!obj) return
        const pos = withGroundPivot([hit.x, 0, hit.z], obj)
        useAppStore.getState().addObject(
          { ...obj, transform: { ...obj.transform, position: pos } },
          { select: true, commit: true },
        )
      }

      el.addEventListener('dragover', onDragOver)
      el.addEventListener('drop', onDrop)
      cleanup = () => {
        el.removeEventListener('dragover', onDragOver)
        el.removeEventListener('drop', onDrop)
      }
    },
    unbind: () => cleanup?.(),
  }
})


import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { resolveFenceVertexXZ } from '@/domain/math'
import { BESS_AI_GEOMETRY_ROLE } from '@/features/planner/aiPasses/plannerUserData'
import { useAppStore } from '@/store/store'

/** In select mode, skip this plane in raycasts so empty clicks hit nothing → Canvas `onPointerMissed` clears selection. */
const interactionPlaneRaycastPassthrough: THREE.Mesh['raycast'] = () => {
  /* no-op: do not add intersections */
}

export function PlannerInteractionLayer({ sizeMeters }: { sizeMeters: number }) {
  const tool = useAppStore((s) => s.ui.tool)
  const fenceDraft = useAppStore((s) => s.ui.fenceDraft)
  const surfaceDraft = useAppStore((s) => s.ui.surfaceDraft)
  const solarDraft = useAppStore((s) => s.ui.solarDraft)
  const measureDraft = useAppStore((s) => s.ui.measureDraft)
  const addFencePoint = useAppStore((s) => s.addFencePoint)
  const addSurfacePoint = useAppStore((s) => s.addSurfacePoint)
  const addSolarPoint = useAppStore((s) => s.addSolarPoint)
  const finishFence = useAppStore((s) => s.finishFence)
  const finishSurface = useAppStore((s) => s.finishSurface)
  const finishSolarArea = useAppStore((s) => s.finishSolarArea)
  const setFenceDraftPreview = useAppStore((s) => s.setFenceDraftPreview)
  const setSurfaceDraftPreview = useAppStore((s) => s.setSurfaceDraftPreview)
  const setSolarDraftPreview = useAppStore((s) => s.setSolarDraftPreview)
  const addMeasurePoint = useAppStore((s) => s.addMeasurePoint)
  const finishMeasure = useAppStore((s) => s.finishMeasure)
  const setMeasureDraftPreview = useAppStore((s) => s.setMeasureDraftPreview)
  const gridSize = useAppStore((s) => s.project.grid.sizeMeters)
  const snapEnabled = useAppStore((s) => s.project.grid.snapEnabled)

  const geomArgs = useMemo((): [number, number] => [sizeMeters, sizeMeters], [sizeMeters])
  const meshRef = useRef<THREE.Mesh>(null)

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    ;(mesh.userData as Record<string, unknown>)[BESS_AI_GEOMETRY_ROLE] = 'interaction'
    const restore = THREE.Mesh.prototype.raycast.bind(mesh)
    mesh.raycast = tool === 'select' ? interactionPlaneRaycastPassthrough : restore
    return () => {
      mesh.raycast = restore
    }
  }, [tool])

  return (
    <mesh
      ref={meshRef}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, 0]}
      onPointerMove={(e) => {
        if (tool === 'fenceDraw') {
          e.stopPropagation()
          setFenceDraftPreview([e.point.x, e.point.z])
        } else if (tool === 'surfaceDraw') {
          e.stopPropagation()
          setSurfaceDraftPreview([e.point.x, e.point.z])
        } else if (tool === 'solarDraw') {
          e.stopPropagation()
          setSolarDraftPreview([e.point.x, e.point.z])
        } else if (tool === 'measureDraw') {
          e.stopPropagation()
          setMeasureDraftPreview([e.point.x, e.point.z])
        }
      }}
      onPointerOut={(e) => {
        if (tool === 'fenceDraw') {
          e.stopPropagation()
          setFenceDraftPreview(null)
        } else if (tool === 'surfaceDraw') {
          e.stopPropagation()
          setSurfaceDraftPreview(null)
        } else if (tool === 'solarDraw') {
          e.stopPropagation()
          setSolarDraftPreview(null)
        } else if (tool === 'measureDraw') {
          e.stopPropagation()
          setMeasureDraftPreview(null)
        }
      }}
      onPointerDown={(e) => {
        if (tool === 'fenceDraw') {
          e.stopPropagation()
          if (e.button === 2) {
            finishFence({ closed: fenceDraft?.closed ?? false, force: true })
            return
          }
          if (e.button !== 0) return
          const [x, z] = resolveFenceVertexXZ(e.point.x, e.point.z, gridSize, snapEnabled)

          const pts = fenceDraft?.points ?? []
          const first = pts[0]
          const canClose = pts.length >= 3 && first
          if (canClose) {
            const dx = x - first[0]
            const dz = z - first[1]
            const closeThreshold = Math.max(0.25, gridSize * 0.75)
            if (Math.hypot(dx, dz) <= closeThreshold) {
              finishFence({ closed: true })
              return
            }
          }

          addFencePoint(x, z)
        } else if (tool === 'surfaceDraw') {
          e.stopPropagation()
          if (e.button === 2) {
            finishSurface({ closed: surfaceDraft?.closed ?? false, force: true })
            return
          }
          if (e.button !== 0) return
          const [x, z] = resolveFenceVertexXZ(e.point.x, e.point.z, gridSize, snapEnabled)

          const pts = surfaceDraft?.points ?? []
          const first = pts[0]
          const canClose = pts.length >= 3 && first
          if (canClose) {
            const dx = x - first[0]
            const dz = z - first[1]
            const closeThreshold = Math.max(0.45, gridSize * 1.0)
            if (Math.hypot(dx, dz) <= closeThreshold) {
              finishSurface({ closed: true })
              return
            }
          }

          addSurfacePoint(x, z)
        } else if (tool === 'solarDraw') {
          e.stopPropagation()
          if (e.button === 2) {
            finishSolarArea({ closed: solarDraft?.closed ?? false, force: true })
            return
          }
          if (e.button !== 0) return
          const [x, z] = resolveFenceVertexXZ(e.point.x, e.point.z, gridSize, snapEnabled)

          const pts = solarDraft?.points ?? []
          const first = pts[0]
          const canClose = pts.length >= 3 && first
          if (canClose) {
            const dx = x - first[0]
            const dz = z - first[1]
            const closeThreshold = Math.max(0.25, gridSize * 0.75)
            if (Math.hypot(dx, dz) <= closeThreshold) {
              finishSolarArea({ closed: true })
              return
            }
          }

          addSolarPoint(x, z)
        } else if (tool === 'measureDraw') {
          e.stopPropagation()
          if (e.button === 2) {
            finishMeasure({ closed: false, force: true })
            return
          }
          if (e.button !== 0) return
          const [x, z] = resolveFenceVertexXZ(e.point.x, e.point.z, gridSize, snapEnabled)

          const pts = measureDraft?.points ?? []
          const first = pts[0]
          const canClose = pts.length >= 3 && first
          if (canClose) {
            const dx = x - first[0]
            const dz = z - first[1]
            const closeThreshold = Math.max(0.45, gridSize * 1.0)
            if (Math.hypot(dx, dz) <= closeThreshold) {
              finishMeasure({ closed: true })
              return
            }
          }

          addMeasurePoint(x, z)
        }
      }}
    >
      <planeGeometry args={geomArgs} />
      <meshBasicMaterial transparent opacity={0} />
    </mesh>
  )
}

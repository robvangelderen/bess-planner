import { useMemo } from 'react'
import { resolveFenceVertexXZ } from '@/domain/math'
import { useAppStore } from '@/store/store'

export function PlannerInteractionLayer({ sizeMeters }: { sizeMeters: number }) {
  const tool = useAppStore((s) => s.ui.tool)
  const fenceDraft = useAppStore((s) => s.ui.fenceDraft)
  const surfaceDraft = useAppStore((s) => s.ui.surfaceDraft)
  const solarDraft = useAppStore((s) => s.ui.solarDraft)
  const addFencePoint = useAppStore((s) => s.addFencePoint)
  const addSurfacePoint = useAppStore((s) => s.addSurfacePoint)
  const addSolarPoint = useAppStore((s) => s.addSolarPoint)
  const finishFence = useAppStore((s) => s.finishFence)
  const finishSurface = useAppStore((s) => s.finishSurface)
  const finishSolarArea = useAppStore((s) => s.finishSolarArea)
  const setFenceDraftPreview = useAppStore((s) => s.setFenceDraftPreview)
  const setSurfaceDraftPreview = useAppStore((s) => s.setSurfaceDraftPreview)
  const setSolarDraftPreview = useAppStore((s) => s.setSolarDraftPreview)
  const gridSize = useAppStore((s) => s.project.grid.sizeMeters)
  const snapEnabled = useAppStore((s) => s.project.grid.snapEnabled)

  const geomArgs = useMemo((): [number, number] => [sizeMeters, sizeMeters], [sizeMeters])

  return (
    <mesh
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
            const closeThreshold = Math.max(0.25, gridSize * 0.75)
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
        }
      }}
    >
      <planeGeometry args={geomArgs} />
      <meshBasicMaterial transparent opacity={0} />
    </mesh>
  )
}

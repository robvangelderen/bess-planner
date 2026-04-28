import { Line } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useAppStore } from '@/store/store'
import { BESS_AI_PASS_EXCLUDE } from '@/features/planner/aiPasses/plannerUserData'
import { buildFencePathSegments } from '@/domain/fencePathSegments'
import { createFencePanelMeterUVGeometry } from '@/features/planner/render/meshes/fencePanelMeterUVGeometry'

const PREVIEW_HEIGHT_M = 2.4
const PREVIEW_THICKNESS_M = 0.06

function draftSegments(points: Array<[number, number]>, preview: [number, number] | null) {
  const segs = buildFencePathSegments(points, false)
  if (preview && points.length > 0) {
    const last = points[points.length - 1]!
    const dx = preview[0] - last[0]
    const dz = preview[1] - last[1]
    const len = Math.hypot(dx, dz)
    if (len > 1e-4) {
      const mid: [number, number] = [last[0] + dx / 2, last[1] + dz / 2]
      const yaw = Math.atan2(dx, dz)
      segs.push({ mid, len, yaw })
    }
  }
  return segs
}

export function FenceDraftPreview() {
  const draft = useAppStore((s) => s.ui.fenceDraft)
  const points = draft?.points ?? []
  const preview = draft?.preview ?? null

  const committedLine = useMemo(
    () => points.map(([x, z]) => [x, 0.02, z] as [number, number, number]),
    [points],
  )

  const rubberLine = useMemo(() => {
    if (!preview || points.length < 1) return null
    const [lx, lz] = points[points.length - 1]!
    const [px, pz] = preview
    return [
      [lx, 0.025, lz] as [number, number, number],
      [px, 0.025, pz] as [number, number, number],
    ]
  }, [points, preview])

  const dummySegs = useMemo(() => draftSegments(points, preview), [points, preview])

  const dummyGeoms = useMemo(
    () => dummySegs.map((s) => createFencePanelMeterUVGeometry(PREVIEW_THICKNESS_M, PREVIEW_HEIGHT_M, s.len)),
    [dummySegs],
  )

  const dummyMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#93c5fd',
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    [],
  )

  useEffect(
    () => () => {
      for (const g of dummyGeoms) g.dispose()
    },
    [dummyGeoms],
  )

  useEffect(
    () => () => {
      dummyMat.dispose()
    },
    [dummyMat],
  )

  const hasCommitted = points.length > 0
  const showPreviewOnly = !hasCommitted && preview !== null

  if (!hasCommitted && preview === null) return null

  return (
    <group userData={{ [BESS_AI_PASS_EXCLUDE]: true }}>
      {points.map(([x, z], idx) => (
        <mesh key={`v-${idx}`} position={[x, 0.03, z]}>
          <sphereGeometry args={[0.12, 10, 8]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      ))}

      {preview ? (
        <mesh position={[preview[0], 0.035, preview[1]]}>
          <sphereGeometry args={[0.1, 10, 8]} />
          <meshBasicMaterial color="#93c5fd" transparent opacity={showPreviewOnly ? 0.95 : 0.75} depthWrite={false} />
        </mesh>
      ) : null}

      {dummySegs.map((s, idx) => (
        <group key={`d-${idx}`} position={[s.mid[0], PREVIEW_HEIGHT_M / 2, s.mid[1]]} rotation={[0, s.yaw, 0]}>
          <mesh geometry={dummyGeoms[idx]} material={dummyMat} renderOrder={5} />
        </group>
      ))}

      {committedLine.length >= 2 ? (
        <Line points={committedLine} color="#fbbf24" lineWidth={2} dashed={false} />
      ) : null}

      {rubberLine ? <Line points={rubberLine} color="#60a5fa" lineWidth={2} dashed={false} /> : null}
    </group>
  )
}

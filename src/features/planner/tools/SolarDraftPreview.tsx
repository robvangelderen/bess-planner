import { Line } from '@react-three/drei'
import { useMemo } from 'react'
import { BESS_AI_PASS_EXCLUDE } from '@/features/planner/aiPasses/plannerUserData'
import { useAppStore } from '@/store/store'

export function SolarDraftPreview() {
  const draft = useAppStore((s) => s.ui.solarDraft)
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

  const hasCommitted = points.length > 0
  const showPreviewOnly = !hasCommitted && preview !== null

  if (!hasCommitted && preview === null) return null

  return (
    <group userData={{ [BESS_AI_PASS_EXCLUDE]: true }}>
      {points.map(([x, z], idx) => (
        <mesh key={`sol-${idx}`} position={[x, 0.03, z]}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshBasicMaterial color="#facc15" />
        </mesh>
      ))}

      {preview ? (
        <mesh position={[preview[0], 0.035, preview[1]]}>
          <sphereGeometry args={[0.1, 12, 10]} />
          <meshBasicMaterial color="#fde047" transparent opacity={showPreviewOnly ? 0.95 : 0.75} depthWrite={false} />
        </mesh>
      ) : null}

      {committedLine.length >= 2 ? (
        <Line points={committedLine} color="#eab308" lineWidth={2} dashed={false} />
      ) : null}

      {rubberLine ? <Line points={rubberLine} color="#fbbf24" lineWidth={2} dashed={false} /> : null}
    </group>
  )
}

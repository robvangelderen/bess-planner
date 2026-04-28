import { Line } from '@react-three/drei'
import { useMemo } from 'react'
import { BESS_AI_PASS_EXCLUDE } from '@/features/planner/aiPasses/plannerUserData'
import { useAppStore } from '@/store/store'

export function SurfaceDraftPreview() {
  const draft = useAppStore((s) => s.ui.surfaceDraft)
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
  const canClose = points.length >= 3

  if (!hasCommitted && preview === null) return null

  return (
    <group userData={{ [BESS_AI_PASS_EXCLUDE]: true }}>
      {points.map(([x, z], idx) => {
        const isFirst = idx === 0
        const ring = isFirst && canClose
        return (
          <group key={`sv-${idx}`} position={[x, 0.03, z]}>
            <mesh>
              <sphereGeometry args={[isFirst && canClose ? 0.14 : 0.12, 12, 10]} />
              <meshBasicMaterial color={isFirst && canClose ? '#fde047' : '#86efac'} />
            </mesh>
            {ring ? (
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.22, 0.34, 28]} />
                <meshBasicMaterial color="#fde047" transparent opacity={0.55} depthWrite={false} />
              </mesh>
            ) : null}
          </group>
        )
      })}

      {preview ? (
        <mesh position={[preview[0], 0.035, preview[1]]}>
          <sphereGeometry args={[0.1, 12, 10]} />
          <meshBasicMaterial color="#6ee7b7" transparent opacity={showPreviewOnly ? 0.95 : 0.75} depthWrite={false} />
        </mesh>
      ) : null}

      {committedLine.length >= 2 ? (
        <Line points={committedLine} color="#34d399" lineWidth={2} dashed={false} />
      ) : null}

      {rubberLine ? <Line points={rubberLine} color="#2dd4bf" lineWidth={2} dashed={false} /> : null}
    </group>
  )
}

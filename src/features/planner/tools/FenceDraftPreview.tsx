import { Line } from '@react-three/drei'
import { useMemo } from 'react'
import { useAppStore } from '@/store/store'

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

  const hasCommitted = points.length > 0
  const showPreviewOnly = !hasCommitted && preview !== null

  if (!hasCommitted && preview === null) return null

  return (
    <group>
      {points.map(([x, z], idx) => (
        <mesh key={`v-${idx}`} position={[x, 0.03, z]}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      ))}

      {preview ? (
        <mesh position={[preview[0], 0.035, preview[1]]}>
          <sphereGeometry args={[0.1, 12, 10]} />
          <meshBasicMaterial color="#93c5fd" transparent opacity={showPreviewOnly ? 0.95 : 0.75} depthWrite={false} />
        </mesh>
      ) : null}

      {committedLine.length >= 2 ? (
        <Line points={committedLine} color="#fbbf24" lineWidth={2} dashed={false} />
      ) : null}

      {rubberLine ? <Line points={rubberLine} color="#60a5fa" lineWidth={2} dashed={false} /> : null}
    </group>
  )
}

import { Line } from '@react-three/drei'
import { useMemo } from 'react'
import { BESS_AI_PASS_EXCLUDE } from '@/features/planner/aiPasses/plannerUserData'
import { useAppStore } from '@/store/store'

const Y = 0.045

function pointsToLine3(points: Array<[number, number]>): Array<[number, number, number]> {
  return points.map(([x, z]) => [x, Y, z] as [number, number, number])
}

export function MeasureDraftPreview() {
  const draft = useAppStore((s) => s.ui.measureDraft)
  const overlay = useAppStore((s) => s.ui.measureOverlay)

  const dPoints = draft?.points ?? []
  const dPreview = draft?.preview ?? null

  const committedLine = useMemo(() => pointsToLine3(dPoints), [dPoints])

  const rubberLine = useMemo(() => {
    if (!dPreview || dPoints.length < 1) return null
    const [lx, lz] = dPoints[dPoints.length - 1]!
    const [px, pz] = dPreview
    return [
      [lx, Y + 0.002, lz] as [number, number, number],
      [px, Y + 0.002, pz] as [number, number, number],
    ]
  }, [dPoints, dPreview])

  const overlayLine = useMemo(() => {
    if (!overlay || overlay.points.length < 2) return null
    const base = pointsToLine3(overlay.points)
    if (overlay.closed && overlay.points.length >= 2) {
      const [x0, , z0] = base[0]!
      return [...base, [x0, Y, z0] as [number, number, number]]
    }
    return base
  }, [overlay])

  const hasDraft = dPoints.length > 0 || dPreview !== null
  const hasOverlay = overlay !== null && overlay.points.length > 0

  if (!hasDraft && !hasOverlay) return null

  const canClose = dPoints.length >= 3

  return (
    <group userData={{ [BESS_AI_PASS_EXCLUDE]: true }}>
      {overlay
        ? overlay.points.map(([x, z], idx) => (
            <mesh key={`o-${idx}`} position={[x, Y + 0.004, z]}>
              <sphereGeometry args={[0.11, 12, 10]} />
              <meshBasicMaterial color="#e9d5ff" />
            </mesh>
          ))
        : null}

      {overlayLine && overlayLine.length >= 2 ? (
        <Line points={overlayLine} color="#c084fc" lineWidth={2.5} dashed={false} />
      ) : null}

      {!overlay
        ? dPoints.map(([x, z], idx) => {
            const isFirst = idx === 0
            const ring = isFirst && canClose
            return (
              <group key={`d-${idx}`} position={[x, Y + 0.006, z]}>
                <mesh>
                  <sphereGeometry args={[isFirst && canClose ? 0.14 : 0.12, 12, 10]} />
                  <meshBasicMaterial color={isFirst && canClose ? '#fde047' : '#a78bfa'} />
                </mesh>
                {ring ? (
                  <mesh rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[0.22, 0.34, 28]} />
                    <meshBasicMaterial color="#fde047" transparent opacity={0.5} depthWrite={false} />
                  </mesh>
                ) : null}
              </group>
            )
          })
        : null}

      {!overlay && dPreview ? (
        <mesh position={[dPreview[0], Y + 0.008, dPreview[1]]}>
          <sphereGeometry args={[0.1, 12, 10]} />
          <meshBasicMaterial color="#ddd6fe" transparent opacity={0.85} depthWrite={false} />
        </mesh>
      ) : null}

      {!overlay && committedLine.length >= 2 ? (
        <Line points={committedLine} color="#a78bfa" lineWidth={2.5} dashed={false} />
      ) : null}

      {!overlay && rubberLine ? <Line points={rubberLine} color="#c4b5fd" lineWidth={2} dashed /> : null}
    </group>
  )
}

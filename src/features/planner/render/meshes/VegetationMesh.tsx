import type { PlacedObject } from '@/types/domain'

export function VegetationMesh({
  obj,
  selected,
  proxyOnly,
}: {
  obj: PlacedObject
  selected: boolean
  proxyOnly: boolean
}) {
  if (obj.kind !== 'tree' && obj.kind !== 'bush') return null
  // Legacy scatters are now instanced on the parent surface; hide orphans from the viewport.
  if (obj.scatteredFromSurfaceId) return null
  const { heightM, radiusM, color } = obj.vegetation
  const accent = selected && !proxyOnly ? '#fbbf24' : (color ?? (obj.kind === 'tree' ? '#22c55e' : '#16a34a'))

  if (obj.kind === 'bush') {
    return (
      <group>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[radiusM, 14, 10]} />
          <meshStandardMaterial color={accent} roughness={0.95} />
        </mesh>
      </group>
    )
  }

  const trunkH = Math.max(0.2, heightM * 0.35)
  const canopyH = Math.max(0.2, heightM - trunkH)
  return (
    <group position={[0, -heightM / 2, 0]}>
      <mesh position={[0, trunkH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radiusM * 0.15, radiusM * 0.2, trunkH, 10]} />
        <meshStandardMaterial color="#7c2d12" roughness={1} />
      </mesh>
      <mesh position={[0, trunkH + canopyH / 2, 0]} castShadow receiveShadow>
        <coneGeometry args={[radiusM, canopyH, 12]} />
        <meshStandardMaterial color={accent} roughness={0.95} />
      </mesh>
    </group>
  )
}


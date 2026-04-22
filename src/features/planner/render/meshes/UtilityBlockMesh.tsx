import type { PlacedObject } from '@/types/domain'

export function UtilityBlockMesh({
  obj,
  selected,
  proxyOnly,
}: {
  obj: PlacedObject
  selected: boolean
  proxyOnly: boolean
}) {
  if (obj.kind !== 'utilityBlock') return null
  const { widthM, depthM, heightM, color, subtype } = obj.utility
  const base = subtype === 'transformer' ? '#f97316' : subtype === 'energyHouse' ? '#a78bfa' : '#94a3b8'
  const accent = selected && !proxyOnly ? '#fbbf24' : (color ?? base)
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[widthM, heightM, depthM]} />
        <meshStandardMaterial color={accent} roughness={0.85} metalness={0.1} />
      </mesh>
    </group>
  )
}


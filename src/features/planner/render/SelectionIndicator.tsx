import type { PlacedObject } from '@/types/domain'

export function SelectionIndicator({ obj }: { obj: PlacedObject }) {
  const r = radiusFor(obj)
  return (
    <group position={[0, 0.02, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[r * 0.92, r, 40]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} />
      </mesh>
    </group>
  )
}

function radiusFor(obj: PlacedObject) {
  switch (obj.kind) {
    case 'container':
      return Math.max(obj.container.widthM, obj.container.depthM) * 0.65
    case 'utilityBlock':
      return Math.max(obj.utility.widthM, obj.utility.depthM) * 0.75
    case 'tree':
    case 'bush':
      return obj.vegetation.radiusM * 1.2
    case 'solarArray': {
      const w = obj.solar.cols * (obj.solar.panelWidthM + obj.solar.gapM)
      const d = obj.solar.rows * (obj.solar.panelDepthM + obj.solar.gapM)
      return Math.max(w, d) * 0.55
    }
    case 'fence': {
      let max = 1
      for (const [x, z] of obj.fence.path.points) {
        max = Math.max(max, Math.hypot(x, z))
      }
      return max * 1.05
    }
    case 'surface': {
      let max = 1
      for (const [x, z] of obj.surface.path.points) {
        max = Math.max(max, Math.hypot(x, z))
      }
      return max * 1.05
    }
    case 'customModel':
      return 1.2
    default:
      return 1
  }
}


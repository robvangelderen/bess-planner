import type { PlacedObject } from '@/types/domain'
import { ContainerMesh } from '@/features/planner/render/meshes/ContainerMesh'
import { FenceMesh } from '@/features/planner/render/meshes/FenceMesh'
import { SolarArrayMesh } from '@/features/planner/render/meshes/SolarArrayMesh'
import { VegetationMesh } from '@/features/planner/render/meshes/VegetationMesh'
import { UtilityBlockMesh } from '@/features/planner/render/meshes/UtilityBlockMesh'
import { CustomModelMesh } from '@/features/planner/render/meshes/CustomModelMesh'
import { SurfaceMesh } from '@/features/planner/render/meshes/SurfaceMesh'

export function ObjectRenderer({
  obj,
  selected,
  forceProxyOnly,
  applyTransform = true,
}: {
  obj: PlacedObject
  selected?: boolean
  forceProxyOnly?: boolean
  applyTransform?: boolean
}) {
  const common = { obj, selected: Boolean(selected), proxyOnly: Boolean(forceProxyOnly) }

  const contents = (
    <>
      {obj.kind === 'container' ? <ContainerMesh {...common} /> : null}
      {obj.kind === 'fence' ? <FenceMesh {...common} /> : null}
      {obj.kind === 'surface' ? <SurfaceMesh {...common} /> : null}
      {obj.kind === 'solarArray' ? <SolarArrayMesh {...common} /> : null}
      {obj.kind === 'tree' || obj.kind === 'bush' ? <VegetationMesh {...common} /> : null}
      {obj.kind === 'utilityBlock' ? <UtilityBlockMesh {...common} /> : null}
      {obj.kind === 'customModel' ? <CustomModelMesh {...common} /> : null}
    </>
  )

  if (!applyTransform) return <group>{contents}</group>

  const t = obj.transform
  return (
    <group position={t.position} rotation={t.rotation} scale={t.scale}>
      {contents}
    </group>
  )
}


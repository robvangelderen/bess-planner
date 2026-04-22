import type { AssetRecord, PlacedObject, Project } from '@/types/domain'

/** Rounded for prompts / JSON size. */
function r(n: number, d = 2) {
  const p = 10 ** d
  return Math.round(n * p) / p
}

function rotYDeg(rotation: PlacedObject['transform']['rotation']) {
  return r(((rotation[1] * 180) / Math.PI + 360) % 360, 1)
}

function summarizeObject(obj: PlacedObject, assets: Record<string, AssetRecord>): Record<string, unknown> {
  const base = {
    id: obj.id,
    kind: obj.kind,
    name: obj.name,
    positionM: obj.transform.position.map((v) => r(v)) as [number, number, number],
    rotationYDeg: rotYDeg(obj.transform.rotation),
    scale: obj.transform.scale.map((v) => r(v)) as [number, number, number],
    semantic: {
      classType: obj.semantic.classType,
      tags: obj.semantic.tags,
      materialHint: obj.semantic.materialHint,
      realismPromptHint: obj.semantic.realismPromptHint,
    },
  }

  switch (obj.kind) {
    case 'container':
      return {
        ...base,
        footprintM: { w: r(obj.container.widthM), d: r(obj.container.depthM), h: r(obj.container.heightM) },
        preset: obj.container.preset,
        color: obj.container.color,
      }
    case 'fence':
      return {
        ...base,
        fence: {
          heightM: r(obj.fence.heightM),
          thicknessM: r(obj.fence.thicknessM),
          vertices: obj.fence.path.points.length,
          closed: obj.fence.path.closed,
          color: obj.fence.color,
        },
      }
    case 'surface':
      return {
        ...base,
        surface: {
          vertices: obj.surface.path.points.length,
          fillColor: obj.surface.color,
          opacity: obj.surface.opacity != null ? r(obj.surface.opacity, 2) : undefined,
          scatterInstanceCount: obj.surface.scatterInstances?.length ?? 0,
        },
      }
    case 'solarArray': {
      const fp = obj.solar.footprint
      const footprintOn = Boolean(fp?.closed && fp.points.length >= 3)
      return {
        ...base,
        solar: {
          rows: obj.solar.rows,
          cols: obj.solar.cols,
          panelM: { w: r(obj.solar.panelWidthM), d: r(obj.solar.panelDepthM) },
          gapM: r(obj.solar.gapM),
          tiltDeg: r(obj.solar.tiltDeg, 1),
          panelLayoutRotationYDeg:
            obj.solar.panelLayoutRotationYDeg != null ? r(obj.solar.panelLayoutRotationYDeg, 1) : undefined,
          drawnFootprint: footprintOn,
          footprintVertices: footprintOn ? fp!.points.length : undefined,
        },
      }
    }
    case 'tree':
    case 'bush':
      return {
        ...base,
        vegetation: {
          heightM: r(obj.vegetation.heightM),
          radiusM: r(obj.vegetation.radiusM),
          color: obj.vegetation.color,
        },
      }
    case 'utilityBlock':
      return {
        ...base,
        utility: {
          wdhM: { w: r(obj.utility.widthM), d: r(obj.utility.depthM), h: r(obj.utility.heightM) },
          subtype: obj.utility.subtype,
        },
      }
    case 'customModel': {
      const ar = assets[obj.model.assetId]
      return {
        ...base,
        customModel: {
          assetId: obj.model.assetId,
          assetName: ar?.name ?? 'unknown',
          showTexture: obj.model.showTexture !== false,
          displayColor: obj.model.displayColor,
        },
      }
    }
    default:
      return base
  }
}

/**
 * Structured scene description for an AI image pass: matches what the planner shows
 * (no instanced scatter rows — those are merged into parent surfaces).
 */
export function buildSceneManifest(project: Project) {
  const objects = Object.values(project.objects).filter((o) => !o.scatteredFromSurfaceId)
  return {
    version: 1 as const,
    site: { groundSizeMeters: r(project.site.groundSizeMeters) },
    objectCount: objects.length,
    objects: objects.map((o) => summarizeObject(o, project.assets)),
  }
}

export type SceneManifest = ReturnType<typeof buildSceneManifest>

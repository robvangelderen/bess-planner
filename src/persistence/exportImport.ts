import type { Project, ProjectExportV1 } from '@/types/domain'
import { getBlob, putBlob } from '@/persistence/db'
import { blobToDataUrl, dataUrlToBlob } from '@/utils/files'

export async function exportProject(project: Project, opts?: { embedAssets?: boolean }): Promise<ProjectExportV1> {
  const base: ProjectExportV1 = {
    meta: project.meta,
    site: project.site,
    grid: project.grid,
    camera: project.camera,
    assets: project.assets,
    objects: project.objects,
    ...(project.aiPresentation ? { aiPresentation: project.aiPresentation } : {}),
  }
  if (!opts?.embedAssets) return base

  const embeddedAssets: ProjectExportV1['embeddedAssets'] = []
  for (const a of Object.values(project.assets)) {
    if (a.source.kind !== 'indexeddb') continue
    const blob = await getBlob(a.source.blobKey)
    if (!blob) continue
    embeddedAssets.push({ assetId: a.id, dataUrl: await blobToDataUrl(blob) })
  }
  let embeddedGroundImage: string | undefined
  if (project.site.groundImageBlobKey) {
    const gb = await getBlob(project.site.groundImageBlobKey)
    if (gb) embeddedGroundImage = await blobToDataUrl(gb)
  }
  return { ...base, embeddedAssets, ...(embeddedGroundImage ? { embeddedGroundImage } : {}) }
}

export async function importProjectExport(data: ProjectExportV1): Promise<Project> {
  // Restore embedded assets into IndexedDB (local-only V1).
  if (data.embeddedAssets?.length) {
    for (const e of data.embeddedAssets) {
      const asset = data.assets[e.assetId]
      if (!asset) continue
      if (asset.source.kind === 'indexeddb') {
        await putBlob(asset.source.blobKey, dataUrlToBlob(e.dataUrl))
      }
    }
  }
  if (data.embeddedGroundImage && data.site.groundImageBlobKey) {
    await putBlob(data.site.groundImageBlobKey, dataUrlToBlob(data.embeddedGroundImage))
  }

  const project: Project = {
    meta: { ...data.meta, updatedAt: Date.now(), version: 1 },
    site: data.site,
    grid: data.grid,
    camera: data.camera,
    assets: data.assets,
    objects: data.objects,
    selection: { selectedIds: [] },
    ...(data.aiPresentation ? { aiPresentation: data.aiPresentation } : {}),
  }
  return project
}


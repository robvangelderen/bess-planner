export type FolderModelManifestEntry = {
  name: string
  fileName: string
  url: string
  format: 'fbx' | 'gltf'
}

export async function fetchFolderModelsManifest(): Promise<FolderModelManifestEntry[]> {
  const res = await fetch('/models/__manifest__.json', { cache: 'no-store' })
  if (!res.ok) return []
  try {
    const data = (await res.json()) as { files?: FolderModelManifestEntry[] }
    return Array.isArray(data.files) ? data.files : []
  } catch {
    return []
  }
}

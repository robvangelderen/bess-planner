import type { Id } from '@/types/domain'

/** Stable id for assets backed by files in the repo `models/` folder. */
export function folderModelAssetId(fileName: string): Id {
  let h = 5381
  for (let i = 0; i < fileName.length; i++) h = (h * 33) ^ fileName.charCodeAt(i)
  const hex = (h >>> 0).toString(16)
  return `foldermodel_${hex}`
}

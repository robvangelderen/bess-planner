import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '@/store/store'
import { getBlob } from '@/persistence/db'
import type { Id } from '@/types/domain'

const urlCache = new Map<string, string>()

export function useAssetUrl(assetId: Id | null) {
  const asset = useAppStore((s) => (assetId ? s.project.assets[assetId] : undefined))
  const [url, setUrl] = useState<string | null>(null)

  const cacheKey = useMemo(() => {
    if (!asset) return null
    if (asset.source.kind === 'indexeddb') return asset.source.blobKey
    if (asset.source.kind === 'url') return `url:${asset.source.url}`
    return `builtin:${asset.id}`
  }, [asset])

  useEffect(() => {
    let alive = true
    async function run() {
      if (!asset || !cacheKey) {
        setUrl(null)
        return
      }
      if (asset.source.kind === 'builtin') {
        setUrl(null)
        return
      }
      if (asset.source.kind === 'url') {
        setUrl(asset.source.url)
        return
      }
      const existing = urlCache.get(cacheKey)
      if (existing) {
        setUrl(existing)
        return
      }
      const blob = await getBlob(asset.source.blobKey)
      if (!alive) return
      if (!blob) {
        setUrl(null)
        return
      }
      const objectUrl = URL.createObjectURL(blob)
      urlCache.set(cacheKey, objectUrl)
      setUrl(objectUrl)
    }
    run()
    return () => {
      alive = false
    }
  }, [asset, cacheKey])

  return url
}


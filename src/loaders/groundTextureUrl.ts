import { useEffect, useState } from 'react'
import { getBlob } from '@/persistence/db'

export function useGroundTextureUrl(blobKey: string | undefined, rev = 0) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    let alive = true

    async function run() {
      if (!blobKey) {
        setUrl(null)
        return
      }
      const blob = await getBlob(blobKey)
      if (!alive) return
      if (!blob) {
        setUrl(null)
        return
      }
      const u = URL.createObjectURL(blob)
      if (!alive) {
        URL.revokeObjectURL(u)
        return
      }
      setUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return u
      })
    }

    void run()
    return () => {
      alive = false
      setUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return null
      })
    }
  }, [blobKey, rev])

  return url
}

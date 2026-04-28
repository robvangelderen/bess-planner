import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { FENCE_DIFFUSE_TEXTURE_URL, FENCE_OPACITY_TEXTURE_URL } from '@/features/planner/materials/fenceTextureUrls'

function configureFenceMap(t: THREE.Texture, colorSpace: THREE.ColorSpace) {
  t.colorSpace = colorSpace
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.repeat.set(1, 1)
  t.anisotropy = 4
  t.needsUpdate = true
}

/** Loads optional PNGs from `public/bess-fence-textures/`; missing files keep `null` maps. */
export function useFenceOptionalTextures() {
  const [diffuse, setDiffuse] = useState<THREE.Texture | null>(null)
  const [opacity, setOpacity] = useState<THREE.Texture | null>(null)

  useEffect(() => {
    let cancelled = false
    const loaded: THREE.Texture[] = []
    const loader = new THREE.TextureLoader()

    loader.load(
      FENCE_DIFFUSE_TEXTURE_URL,
      (t) => {
        if (cancelled) {
          t.dispose()
          return
        }
        configureFenceMap(t, THREE.SRGBColorSpace)
        loaded.push(t)
        setDiffuse(t)
      },
      undefined,
      () => {
        if (!cancelled) setDiffuse(null)
      },
    )

    loader.load(
      FENCE_OPACITY_TEXTURE_URL,
      (t) => {
        if (cancelled) {
          t.dispose()
          return
        }
        configureFenceMap(t, THREE.NoColorSpace)
        loaded.push(t)
        setOpacity(t)
      },
      undefined,
      () => {
        if (!cancelled) setOpacity(null)
      },
    )

    return () => {
      cancelled = true
      for (const tx of loaded) tx.dispose()
      setDiffuse(null)
      setOpacity(null)
    }
  }, [])

  return { diffuseMap: diffuse, opacityMap: opacity }
}

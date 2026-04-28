import { Grid } from '@react-three/drei'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useAppStore } from '@/store/store'
import { BESS_AI_GEOMETRY_ROLE } from '@/features/planner/aiPasses/plannerUserData'
import { useGroundTextureUrl } from '@/loaders/groundTextureUrl'
import { DEG2RAD } from '@/domain/math'

/** Grey base only when no aerial (avoids two large planes fighting depth). */
const Y_BASE_PLANE = -0.012
/** Aerial sits above logical y=0; grid sits higher still when aerial is on (larger gap vs grid shader). */
const Y_AERIAL = 0.01
const Y_GRID_NO_AERIAL = 0.022
const Y_GRID_WITH_AERIAL = 0.08

const noopRaycast: THREE.Mesh['raycast'] = () => {
  /* Visual-only; ray hits use PlannerInteractionLayer (y=0) and scene objects. */
}

/** Drei Grid already remaps plane vertices in the shader (position.xzy) to lie on XZ; do not rotate the mesh or it becomes vertical. */
export function PlannerGround({ sizeMeters }: { sizeMeters: number }) {
  const site = useAppStore((s) => s.project.site)
  const gridEnabled = useAppStore((s) => s.project.grid.enabled)
  const gridSize = useAppStore((s) => s.project.grid.sizeMeters)
  const theme = useAppStore((s) => s.ui.viewportTheme)

  const hideGroundImage = site.hideGroundImage === true
  const groundBlobKey = hideGroundImage ? undefined : site.groundImageBlobKey
  const groundRev = site.groundImageRev ?? 0
  const textureUrl = useGroundTextureUrl(groundBlobKey, groundRev)

  const groundArgs = useMemo((): [number, number] => [sizeMeters, sizeMeters], [sizeMeters])
  const [groundMap, setGroundMap] = useState<THREE.Texture | null>(null)
  const [imgPx, setImgPx] = useState<{ w: number; h: number } | null>(null)
  const hasAerial = Boolean(groundMap)

  const baseMeshRef = useRef<THREE.Mesh>(null)
  const aerialMeshRef = useRef<THREE.Mesh>(null)
  const gridMeshRef = useRef<THREE.Mesh>(null)

  useEffect(() => {
    if (!textureUrl) {
      setGroundMap((prev) => {
        prev?.dispose()
        return null
      })
      setImgPx(null)
      return
    }
    const loader = new THREE.TextureLoader()
    let cancelled = false
    loader.load(textureUrl, (tex) => {
      tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 8
      const w = tex.image?.width
      const h = tex.image?.height
      if (cancelled) {
        tex.dispose()
        return
      }
      if (w && h) setImgPx({ w, h })
      else setImgPx(null)
      setGroundMap((prev) => {
        prev?.dispose()
        return tex
      })
    })
    return () => {
      cancelled = true
      setGroundMap((prev) => {
        prev?.dispose()
        return null
      })
      setImgPx(null)
    }
  }, [textureUrl])

  useLayoutEffect(() => {
    const m = baseMeshRef.current
    if (!m) return
    ;(m.userData as Record<string, unknown>)[BESS_AI_GEOMETRY_ROLE] = 'ground'
    const orig = m.raycast.bind(m)
    m.raycast = noopRaycast
    return () => {
      m.raycast = orig
    }
  }, [hasAerial])

  useLayoutEffect(() => {
    const m = aerialMeshRef.current
    if (!m) return
    ;(m.userData as Record<string, unknown>)[BESS_AI_GEOMETRY_ROLE] = 'ground'
    const orig = m.raycast.bind(m)
    m.raycast = noopRaycast
    return () => {
      m.raycast = orig
    }
  }, [hasAerial])

  useLayoutEffect(() => {
    const m = gridMeshRef.current
    if (!m || !gridEnabled) return
    ;(m.userData as Record<string, unknown>)[BESS_AI_GEOMETRY_ROLE] = 'grid'
    const orig = m.raycast.bind(m)
    m.raycast = noopRaycast
    return () => {
      m.raycast = orig
    }
  }, [gridEnabled, sizeMeters])

  const baseColor = theme === 'light' ? '#e5e7eb' : '#0b1220'

  const { widthM, heightM, offsetX, offsetZ, rotY } = useMemo(() => {
    const ox = site.groundImageOffsetXM ?? 0
    const oz = site.groundImageOffsetZM ?? 0
    const ry = (site.groundImageRotationYDeg ?? 0) * DEG2RAD
    if (!hasAerial || !imgPx || imgPx.w <= 0 || imgPx.h <= 0) {
      return { widthM: sizeMeters, heightM: sizeMeters, offsetX: ox, offsetZ: oz, rotY: ry }
    }
    const aspect = imgPx.w / imgPx.h
    let wM = site.groundImageWidthM
    let hM = site.groundImageHeightM
    if (wM != null && hM == null) {
      hM = wM / aspect
    } else if (hM != null && wM == null) {
      wM = hM * aspect
    } else if (wM == null && hM == null) {
      wM = sizeMeters
      hM = wM / aspect
    } else {
      wM = wM!
      hM = hM!
    }
    return { widthM: wM, heightM: hM, offsetX: ox, offsetZ: oz, rotY: ry }
  }, [
    hasAerial,
    imgPx,
    site.groundImageWidthM,
    site.groundImageHeightM,
    site.groundImageOffsetXM,
    site.groundImageOffsetZM,
    site.groundImageRotationYDeg,
    sizeMeters,
  ])

  const aerialArgs = useMemo((): [number, number] => [widthM, heightM], [widthM, heightM])

  const gridCellThickness = hasAerial ? 0.2 : 0.8
  const gridSectionThickness = hasAerial ? 0.55 : 1.4
  const gridY = hasAerial ? Y_GRID_WITH_AERIAL : Y_GRID_NO_AERIAL

  return (
    <group>
      {!hasAerial ? (
        <mesh ref={baseMeshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, Y_BASE_PLANE, 0]} receiveShadow>
          <planeGeometry args={groundArgs} />
          <meshStandardMaterial color={baseColor} roughness={1} metalness={0} />
        </mesh>
      ) : null}

      {hasAerial ? (
        <group position={[offsetX, Y_AERIAL, offsetZ]} rotation={[0, rotY, 0]}>
          <mesh ref={aerialMeshRef} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={aerialArgs} />
            <meshBasicMaterial map={groundMap} toneMapped={false} />
          </mesh>
        </group>
      ) : null}

      {gridEnabled ? (
        <Grid
          ref={gridMeshRef}
          position={[0, gridY, 0]}
          args={[sizeMeters, sizeMeters]}
          cellSize={gridSize}
          cellThickness={gridCellThickness}
          cellColor={theme === 'light' ? '#cbd5e1' : '#1f2937'}
          sectionSize={gridSize * 10}
          sectionThickness={gridSectionThickness}
          sectionColor={theme === 'light' ? '#94a3b8' : '#374151'}
          fadeDistance={sizeMeters * 0.55}
          fadeStrength={1}
          infiniteGrid={false}
        />
      ) : null}
    </group>
  )
}

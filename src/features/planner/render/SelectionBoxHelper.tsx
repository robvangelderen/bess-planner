import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/** World-axis bounding box outline for selection (does not alter object materials). */
export function SelectionBoxHelper({ root, enabled }: { root: THREE.Object3D | null; enabled: boolean }) {
  const scene = useThree((s) => s.scene)
  const helperRef = useRef<THREE.BoxHelper | null>(null)

  useEffect(() => {
    if (!enabled || !root) return
    const h = new THREE.BoxHelper(root, 0xfbbf24)
    ;(h.material as THREE.LineBasicMaterial).transparent = true
    ;(h.material as THREE.LineBasicMaterial).opacity = 0.95
    helperRef.current = h
    scene.add(h)
    return () => {
      scene.remove(h)
      h.geometry.dispose()
      ;(h.material as THREE.Material).dispose()
      helperRef.current = null
    }
  }, [enabled, root, scene])

  useFrame(() => {
    helperRef.current?.update()
  })

  return null
}

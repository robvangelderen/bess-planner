import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { captureAiGeometryPasses } from '@/features/planner/aiPasses/captureAiGeometryPasses'
import { viewportCaptureApi } from '@/features/planner/viewportCapture'

type OrbitControlsLike = {
  rotateLeft: (radians: number) => void
  update: () => void
}

function asOrbitControls(raw: unknown): OrbitControlsLike | null {
  if (!raw || typeof raw !== 'object') return null
  const c = raw as { rotateLeft?: unknown; update?: unknown }
  if (typeof c.rotateLeft !== 'function' || typeof c.update !== 'function') return null
  return c as OrbitControlsLike
}

/** Binds WebGL canvas → data URL capture for {@link viewportCaptureApi}. */
export function ViewportSnapshotBridge() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls)

  useEffect(() => {
    const snapshot = (format: 'png' | 'jpeg') => {
      const prevTarget = gl.getRenderTarget()
      gl.setRenderTarget(null)
      gl.render(scene, camera)
      gl.setRenderTarget(prevTarget)
      return format === 'jpeg' ? gl.domElement.toDataURL('image/jpeg', 0.92) : gl.domElement.toDataURL('image/png')
    }

    const snapshotWithReferenceYaws = (format: 'png' | 'jpeg', referenceYawDegrees?: number[]) => {
      const yaws = (referenceYawDegrees?.length ? referenceYawDegrees : [22, -22]).slice(0, 15)
      const orbit = asOrbitControls(controls)

      const prevTarget = gl.getRenderTarget()
      const captureOnce = () => {
        gl.setRenderTarget(null)
        gl.render(scene, camera)
        gl.setRenderTarget(prevTarget)
        return format === 'jpeg' ? gl.domElement.toDataURL('image/jpeg', 0.92) : gl.domElement.toDataURL('image/png')
      }

      if (!orbit) {
        return [captureOnce()]
      }

      const out: string[] = [captureOnce()]
      for (const deg of yaws) {
        const rad = THREE.MathUtils.degToRad(deg)
        if (rad === 0) continue
        orbit.rotateLeft(rad)
        orbit.update()
        out.push(captureOnce())
        orbit.rotateLeft(-rad)
        orbit.update()
      }
      return out
    }

    const captureAiGeometryPassesBound = (format: 'png' | 'jpeg') =>
      captureAiGeometryPasses(gl, scene, camera, format)

    viewportCaptureApi.register({ snapshot, snapshotWithReferenceYaws, captureAiGeometryPasses: captureAiGeometryPassesBound })
    return () => viewportCaptureApi.unregister()
  }, [gl, scene, camera, controls])

  return null
}

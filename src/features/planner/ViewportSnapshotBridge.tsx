import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { viewportCaptureApi } from '@/features/planner/viewportCapture'

/** Binds WebGL canvas → data URL capture for {@link viewportCaptureApi}. */
export function ViewportSnapshotBridge() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)

  useEffect(() => {
    const snapshot = (format: 'png' | 'jpeg') => {
      const prevTarget = gl.getRenderTarget()
      gl.setRenderTarget(null)
      gl.render(scene, camera)
      gl.setRenderTarget(prevTarget)
      return format === 'jpeg' ? gl.domElement.toDataURL('image/jpeg', 0.92) : gl.domElement.toDataURL('image/png')
    }
    viewportCaptureApi.register(snapshot)
    return () => viewportCaptureApi.unregister()
  }, [gl, scene, camera])

  return null
}

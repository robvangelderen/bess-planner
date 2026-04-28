import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useAppStore } from '@/store/store'
import { SceneObjects } from '@/features/planner/SceneObjects'
import { PlannerGround } from '@/features/planner/PlannerGround'
import { PlannerInteractionLayer } from '@/features/planner/PlannerInteractionLayer'
import { FenceDraftPreview } from '@/features/planner/tools/FenceDraftPreview'
import { SurfaceDraftPreview } from '@/features/planner/tools/SurfaceDraftPreview'
import { SolarDraftPreview } from '@/features/planner/tools/SolarDraftPreview'
import { MeasureDraftPreview } from '@/features/planner/tools/MeasureDraftPreview'
import { MeasureToolHud } from '@/features/planner/MeasureToolHud'
import { usePlannerDrop } from '@/features/planner/hooks/usePlannerDrop'
import { usePlannerShortcuts } from '@/features/planner/hooks/usePlannerShortcuts'
import type { Id } from '@/types/domain'
import { ViewportControlsHelp } from '@/features/planner/ViewportControlsHelp'
import { ViewportSnapshotBridge } from '@/features/planner/ViewportSnapshotBridge'
import { ViewportSnapshotButton } from '@/features/planner/ViewportSnapshotButton'

export function PlannerViewport() {
  const topDown = useAppStore((s) => s.project.camera.topDown)
  const cameraMode = useAppStore((s) => s.project.camera.mode)
  const groundSize = useAppStore((s) => s.project.site.groundSizeMeters)
  const tool = useAppStore((s) => s.ui.tool)
  const viewportTheme = useAppStore((s) => s.ui.viewportTheme)
  const selectedIds = useAppStore((s) => s.project.selection.selectedIds)
  const objects = useAppStore((s) => s.project.objects)

  const [orbitEnabled, setOrbitEnabled] = useState(true)
  const orbitRef = useRef<any>(null)
  const clearSelection = useAppStore((s) => s.clearSelection)
  const interacting = useAppStore((s) => s.ui.interacting)
  const orbitTarget = useAppStore((s) => s.ui.orbitTarget)
  const cameraRig = useAppStore((s) => s.ui.cameraRig)

  const fullOrbit = cameraRig === 'free' || !topDown

  usePlannerShortcuts()

  const cameraProps = useMemo(() => {
    if (cameraMode === 'orthographic') {
      return { orthographic: true as const }
    }
    return { orthographic: false as const }
  }, [cameraMode])

  useEffect(() => {
    const controls = orbitRef.current
    if (!controls) return
    if (orbitTarget !== 'selection') return
    const selectedId = selectedIds.length === 1 ? selectedIds[0] : null
    if (!selectedId) return
    const obj = objects[selectedId]
    if (!obj) return
    const [x, y, z] = obj.transform.position
    controls.target.set(x, y, z)
    controls.update?.()
  }, [selectedIds, objects, orbitTarget])

  return (
    <div
      className={
        viewportTheme === 'light'
          ? 'relative h-full w-full bg-neutral-200'
          : 'relative h-full w-full bg-neutral-900'
      }
    >
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }}
        camera={
          cameraProps.orthographic
            ? ({ position: [0, 80, 0], near: 0.1, far: 2000, zoom: 12 } as any)
            : ({ position: [0, 80, 80], near: 0.1, far: 2000, fov: 50 } as any)
        }
        onCreated={({ camera }) => {
          camera.lookAt(0, 0, 0)
        }}
        onPointerMissed={() => {
          if (tool !== 'select') return
          if (interacting) return
          clearSelection()
        }}
      >
        <PlannerHtmlDropBinder />
        <ViewportSnapshotBridge />
        <ViewportGlClearColor />
        <ambientLight intensity={0.6} />
        <directionalLight position={[50, 80, 30]} intensity={0.8} />
        <PlannerGround sizeMeters={groundSize} />
        <PlannerInteractionLayer sizeMeters={groundSize} />
        <SceneObjects onGizmoDragStateChange={(dragging) => setOrbitEnabled(!dragging)} />
        {tool === 'fenceDraw' ? <FenceDraftPreview /> : null}
        {tool === 'surfaceDraw' ? <SurfaceDraftPreview /> : null}
        {tool === 'solarDraw' ? <SolarDraftPreview /> : null}
        {tool === 'measureDraw' ? <MeasureDraftPreview /> : null}
        <OrbitTargetFollower orbitRef={orbitRef} />
        <OrbitControls
          ref={orbitRef as any}
          enabled={orbitEnabled}
          makeDefault
          enableDamping
          dampingFactor={0.12}
          enableRotate={tool === 'select'}
          enableZoom
          enablePan
          screenSpacePanning
          rotateSpeed={0.55}
          panSpeed={0.9}
          zoomSpeed={0.9}
          maxPolarAngle={fullOrbit ? Math.PI - 0.001 : 0.12}
          minPolarAngle={fullOrbit ? 0.001 : 0.02}
          target={[0, 0, 0]}
        />
        <OrbitMouseBindings />
        <ViewportBlockContextMenu />
      </Canvas>

      <ViewportHint />
      <MeasureToolHud />
      <ViewportSnapshotButton />
      <ViewportControlsHelp />
    </div>
  )
}

/** HTML5 drag/drop must read the live R3F camera (orbit moves it); `onCreated` captured a stale camera and raycasts missed the ground. */
/**
 * Pan with LMB, orbit with RMB, dolly with MMB; wheel zoom is default on OrbitControls.
 * Re-applies when the active tool changes in case OrbitControls resets bindings.
 */
function OrbitMouseBindings() {
  const tool = useAppStore((s) => s.ui.tool)
  const controls = useThree((s) => s.controls) as {
    mouseButtons?: { LEFT: number; MIDDLE: number; RIGHT: number }
  } | null

  useLayoutEffect(() => {
    const c = controls
    if (!c?.mouseButtons) return
    c.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    }
  }, [controls, tool])

  return null
}

function ViewportBlockContextMenu() {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    const el = gl.domElement
    const fn = (e: MouseEvent) => {
      e.preventDefault()
    }
    el.addEventListener('contextmenu', fn)
    return () => el.removeEventListener('contextmenu', fn)
  }, [gl])
  return null
}

function PlannerHtmlDropBinder() {
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const ctxRef = useRef({ camera, size: { width: size.width, height: size.height } })
  ctxRef.current = { camera, size: { width: size.width, height: size.height } }

  useEffect(() => {
    usePlannerDrop.getState().bindToDom(gl.domElement, () => ctxRef.current)
    return () => usePlannerDrop.getState().unbind()
  }, [gl])
  return null
}

function ViewportGlClearColor() {
  const theme = useAppStore((s) => s.ui.viewportTheme)
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    gl.setClearColor(theme === 'light' ? '#d4d4d8' : '#0a0a0a')
  }, [gl, theme])
  return null
}

function OrbitTargetFollower({ orbitRef }: { orbitRef: React.RefObject<any> }) {
  const orbitTarget = useAppStore((s) => s.ui.orbitTarget)
  const selectedIds = useAppStore((s) => s.project.selection.selectedIds)
  const objects = useAppStore((s) => s.project.objects)
  const cameraRig = useAppStore((s) => s.ui.cameraRig)

  const desired = useRef(new THREE.Vector3(0, 0, 0))

  useFrame(() => {
    const controls = orbitRef.current
    if (!controls) return
    if (cameraRig !== 'free') return
    if (orbitTarget !== 'selection') return
    const selectedId = selectedIds.length === 1 ? selectedIds[0] : null
    if (!selectedId) return
    const obj = objects[selectedId]
    if (!obj) return
    const [x, y, z] = obj.transform.position
    desired.current.set(x, y, z)
    // Smoothly follow selection pivot; keeps orbit stable while moving objects.
    controls.target.lerp(desired.current, 0.35)
    controls.update?.()
  })

  return null
}

function ViewportHint() {
  const tool = useAppStore((s) => s.ui.tool)
  const selectedCount = useAppStore((s) => s.project.selection.selectedIds.length)
  const [primaryId] = useAppStore((s) => s.project.selection.selectedIds) as Id[]
  const topDown = useAppStore((s) => s.project.camera.topDown)
  const cameraRig = useAppStore((s) => s.ui.cameraRig)

  const hint =
    tool === 'fenceDraw'
      ? 'Fence tool: click points, press Enter to finish, Esc to cancel.'
      : tool === 'surfaceDraw'
        ? 'Surface tool: click at least 3 corners, close on first point or Enter / RMB to finish. Scatter foliage in Properties. Esc cancels.'
        : tool === 'solarDraw'
          ? 'Solar area tool: click corners of the pad, close on first point or Enter / RMB. Panels fill inside the shape.'
          : tool === 'measureDraw'
            ? 'Measure: click path vertices on the ground. Snap to first point (≥3) or Enter to close — area in hectares. RMB finishes an open path. Esc exits.'
            : selectedCount > 0
              ? `Selected: ${selectedCount}${primaryId ? ` (${primaryId})` : ''}. Drag gizmo to move/rotate${selectedCount > 1 ? ' (all selected move together)' : ''}.`
              : 'Drag assets in from the left. LMB click to select (Shift/Ctrl multi-select). LMB drag on empty space pans; RMB drag orbits; wheel zooms.'

  const sub =
    topDown && cameraRig !== 'free' && tool === 'select'
      ? 'Planner top-down framing is on for this project — set Camera → Free in the gear menu for full pitch orbit.'
      : null

  return (
    <div className="pointer-events-none absolute left-3 top-3 rounded-md border border-neutral-800 bg-neutral-950/70 px-3 py-2 text-xs text-neutral-200 backdrop-blur">
      <div>{hint}</div>
      {sub ? <div className="mt-1 text-[11px] text-neutral-400">{sub}</div> : null}
    </div>
  )
}


import { TransformControls } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { flushSync } from 'react-dom'
import * as THREE from 'three'
import { useAppStore, type ToolMode } from '@/store/store'
import type { Id, PlacedObject, Transform } from '@/types/domain'
import { BESS_SELECTABLE_ID } from '@/features/planner/aiPasses/plannerUserData'
import { ObjectRenderer } from '@/features/planner/render/ObjectRenderer'
import { useShiftHeld } from '@/hooks/useShiftHeld'

function selectableIdFromHit(hit: THREE.Object3D | undefined): Id | null {
  let o: THREE.Object3D | null = hit ?? null
  while (o) {
    const id = (o.userData as Record<string, unknown>)[BESS_SELECTABLE_ID]
    if (typeof id === 'string') return id
    o = o.parent
  }
  return null
}

export function SceneObjects({ onGizmoDragStateChange }: { onGizmoDragStateChange?: (dragging: boolean) => void }) {
  const objects = useAppStore((s) => s.project.objects)
  const selectedIds = useAppStore((s) => s.project.selection.selectedIds)
  const tool = useAppStore((s) => s.ui.tool)
  const gizmoMode = useAppStore((s) => s.ui.gizmoMode)
  const grid = useAppStore((s) => s.project.grid)

  const selectOnly = useAppStore((s) => s.selectOnly)
  const addToSelection = useAppStore((s) => s.addToSelection)
  const removeFromSelection = useAppStore((s) => s.removeFromSelection)

  const beginInteraction = useAppStore((s) => s.beginInteraction)
  const endInteraction = useAppStore((s) => s.endInteraction)
  const duplicateSelected = useAppStore((s) => s.duplicateSelected)

  const shiftHeld = useShiftHeld()

  /** Gizmo attaches to the last shift-selected object so new picks stay intuitive. */
  const gizmoPrimaryId: Id | null = selectedIds.length > 0 ? selectedIds[selectedIds.length - 1] : null
  const gizmoPrimaryObject = gizmoPrimaryId ? objects[gizmoPrimaryId] : null

  const rendered = useMemo(() => Object.values(objects), [objects])
  const tcRef = useRef<any>(null)
  const selectedGroupRef = useRef<THREE.Group | null>(null)
  const dragStartTransformsRef = useRef<Map<Id, Transform>>(new Map())

  // Avoid `detach()` when switching attach target (shift in-place duplicate): three.js
  // TransformControls clears `axis` on detach and the active drag would stop mid-gesture.
  useLayoutEffect(() => {
    const tc = tcRef.current
    const grp = selectedGroupRef.current
    if (!tc) return
    if (grp) tc.attach(grp)
    else tc.detach?.()
  }, [gizmoPrimaryId])

  useEffect(() => {
    return () => {
      tcRef.current?.detach?.()
    }
  }, [])

  return (
    <group>
      {rendered.map((obj) => (
        <SelectableObject
          key={obj.id}
          obj={obj}
          selected={selectedIds.includes(obj.id)}
          tool={tool}
          onGroupRef={(g) => {
            if (obj.id === gizmoPrimaryId) selectedGroupRef.current = g
            else if (selectedGroupRef.current === g) selectedGroupRef.current = null
          }}
          onSelect={(e) => {
            e.stopPropagation()
            if (e.shiftKey) addToSelection(obj.id)
            else if (e.ctrlKey || e.metaKey) removeFromSelection(obj.id)
            else selectOnly(obj.id)
          }}
        />
      ))}

      {tool === 'select' && gizmoPrimaryObject ? (
        <TransformControls
          ref={tcRef}
          size={1.35}
          space={gizmoMode === 'translate' ? 'world' : 'local'}
          mode={gizmoMode}
          showX={gizmoMode === 'translate'}
          showY={gizmoMode === 'rotate'}
          showZ={gizmoMode === 'translate'}
          translationSnap={grid.snapEnabled ? grid.sizeMeters : undefined}
          rotationSnap={grid.snapEnabled ? (grid.snapRotationDeg * Math.PI) / 180 : undefined}
          onMouseDown={(e) => {
            const pe = e as ThreeEvent<PointerEvent> | undefined
            const shift = Boolean(pe?.shiftKey || pe?.nativeEvent?.shiftKey || shiftHeld.current)
            const didShiftInPlaceDup = gizmoMode === 'translate' && shift && selectedIds.length >= 1
            if (didShiftInPlaceDup) {
              flushSync(() => duplicateSelected({ inPlace: true }))
            }
            const st = useAppStore.getState()
            const ids = st.project.selection.selectedIds
            const m = new Map<Id, Transform>()
            for (const id of ids) {
              const o = st.project.objects[id]
              if (!o) continue
              m.set(id, cloneTransform(o.transform))
            }
            dragStartTransformsRef.current = m
            beginInteraction(didShiftInPlaceDup ? { skipCommit: true } : undefined)
            onGizmoDragStateChange?.(true)
          }}
          onMouseUp={() => {
            endInteraction()
            onGizmoDragStateChange?.(false)
          }}
          onObjectChange={() => {
            if (!useAppStore.getState().ui.interacting) return
            const grp = selectedGroupRef.current
            if (!grp) return
            const st = useAppStore.getState()
            const ids = st.project.selection.selectedIds
            const primaryId = ids[ids.length - 1]
            if (!primaryId) return
            const initMap = dragStartTransformsRef.current
            const initP = initMap.get(primaryId)
            if (!initP) return
            const p = grp.position
            const r = grp.rotation
            const s = grp.scale
            const dPos = { x: p.x - initP.position[0], y: p.y - initP.position[1], z: p.z - initP.position[2] }
            const dRy = r.y - initP.rotation[1]
            const updates: Record<Id, Transform> = {}
            for (const id of ids) {
              const i0 = initMap.get(id)
              if (!i0) continue
              updates[id] = {
                position: [i0.position[0] + dPos.x, i0.position[1] + dPos.y, i0.position[2] + dPos.z],
                rotation: [0, i0.rotation[1] + dRy, 0],
                scale: id === primaryId ? [s.x, s.y, s.z] : [...i0.scale],
              }
            }
            st.setObjectsTransformsLive(updates)
          }}
        />
      ) : null}
    </group>
  )
}

function cloneTransform(t: Transform): Transform {
  return {
    position: [...t.position],
    rotation: [...t.rotation],
    scale: [...t.scale],
  }
}

function SelectableObject({
  obj,
  selected,
  tool,
  onGroupRef,
  onSelect,
}: {
  obj: PlacedObject
  selected: boolean
  tool: ToolMode
  onGroupRef: (g: THREE.Group | null) => void
  onSelect: (e: any) => void
}) {
  if (obj.visible === false) return null
  const t = obj.transform
  return (
    <group
      ref={(node) => {
        if (node) (node.userData as Record<string, unknown>)[BESS_SELECTABLE_ID] = obj.id
        onGroupRef(node)
      }}
      position={t.position}
      rotation={t.rotation}
      scale={t.scale}
      onPointerDown={(e) => {
        if (tool !== 'select') return
        if (useAppStore.getState().ui.interacting) return
        const top = e.intersections[0]?.object
        if (selectableIdFromHit(top) !== obj.id) return
        e.stopPropagation()
        onSelect(e)
      }}
    >
      <ObjectRenderer obj={obj} selected={selected} applyTransform={false} />
    </group>
  )
}


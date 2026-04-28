export function ControlsShortcutList() {
  return (
    <div className="space-y-2">
      <Item k="Pan" v="LMB drag (on empty ground / background)" />
      <Item k="Orbit / tilt" v="RMB drag (select tool only; draw tools use RMB to finish shapes)" />
      <Item k="Zoom" v="Mouse wheel (middle mouse drag also dollies)" />
      <Item k="Select tool" v="V" />
      <Item k="Fence tool" v="F — click points; Enter or RMB to finish; Esc cancel" />
      <Item k="Surface tool" v="S — closed polygon on ground; Enter or RMB (≥3 points); scatter foliage in Properties" />
      <Item k="Solar area tool" v="P — pad footprint; Enter or RMB (≥3 points)" />
      <Item k="Measure tool" v="M or ruler icon — path length; close loop (≥3) for area in ha; RMB open path; M / ruler again or Esc exits" />
      <Item k="Surface foliage" v="Properties (surface selected): show/hide trees for that surface; scatter fills the polygon" />
      <Item k="Move gizmo" v="G" />
      <Item k="Rotate gizmo" v="R" />
      <Item k="Duplicate" v="Ctrl/Cmd + D (offset copy)" />
      <Item k="Duplicate + drag" v="Hold Shift and drag the Move gizmo — in-place copy of all selected objects, then drag the copies" />
      <Item k="Multi-select" v="Shift+click adds to selection; Ctrl/Cmd+click removes; gizmo on last picked moves/rotates all" />
      <Item k="Undo/Redo" v="Ctrl/Cmd + Z / Ctrl/Cmd + Shift+Z" />
      <Item k="Delete" v="Delete / Backspace" />
      <Item k="Viewport snapshot" v="Camera button under gear — PNG or JPG" />
      <Item
        k="AI realistic render"
        v="Right panel → AI render: capture + POST to your proxy; hints in Properties (Semantic) and project-wide fields there"
      />
    </div>
  )
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="text-neutral-400">{k}</div>
      <div className="text-right">{v}</div>
    </div>
  )
}

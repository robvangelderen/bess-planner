export function ControlsShortcutList() {
  return (
    <div className="space-y-2">
      <Item k="Pan" v="MMB drag" />
      <Item k="Orbit / tilt" v="RMB drag, or Alt + MMB drag" />
      <Item k="Zoom" v="Mouse wheel" />
      <Item k="Select tool" v="V" />
      <Item k="Fence tool" v="F — click points; Enter or RMB to finish; Esc cancel" />
      <Item k="Surface tool" v="S — closed polygon on ground; Enter or RMB (≥3 points); scatter foliage in Properties" />
      <Item k="Surface foliage" v="Properties (surface selected): show/hide trees for that surface; scatter fills the polygon" />
      <Item k="Move gizmo" v="G" />
      <Item k="Rotate gizmo" v="R" />
      <Item k="Duplicate" v="Ctrl/Cmd + D (offset copy)" />
      <Item k="Duplicate + drag" v="Hold Shift and drag Move gizmo — copy moves with the mouse in one stroke" />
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

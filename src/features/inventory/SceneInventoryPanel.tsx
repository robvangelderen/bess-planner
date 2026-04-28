import { useMemo } from 'react'
import { useAppStore } from '@/store/store'
import type { PlacedObject } from '@/types/domain'

export function SceneInventoryPanel() {
  const objects = useAppStore((s) => s.project.objects)
  const selected = useAppStore((s) => s.project.selection.selectedIds)
  const selectOnly = useAppStore((s) => s.selectOnly)
  const addToSelection = useAppStore((s) => s.addToSelection)
  const removeFromSelection = useAppStore((s) => s.removeFromSelection)
  const updateObject = useAppStore((s) => s.updateObject)

  const list = useMemo(
    () =>
      Object.values(objects)
        .filter((o) => !o.scatteredFromSurfaceId)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [objects],
  )

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-neutral-800 p-3">
        <div className="text-sm font-semibold">Scene Inventory</div>
        <div className="mt-1 text-xs text-neutral-400">
        {list.length} objects · Shift+click to add to selection, Ctrl/Cmd+click to remove
      </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3" onContextMenu={(e) => e.preventDefault()}>
        {list.length === 0 ? (
          <div className="text-xs text-neutral-400">Nothing placed yet. Drag assets into the viewport.</div>
        ) : (
          <div className="grid gap-2">
            {list.map((o) => (
              <InventoryRow
                key={o.id}
                obj={o}
                isSelected={selected.includes(o.id)}
                onSelect={(e) => {
                  if (e.shiftKey) addToSelection(o.id)
                  else if (e.ctrlKey || e.metaKey) removeFromSelection(o.id)
                  else selectOnly(o.id)
                }}
                onToggleVisible={() =>
                  updateObject(o.id, (x) => ({ ...x, visible: x.visible === false ? true : false }))
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function InventoryRow({
  obj,
  isSelected,
  onSelect,
  onToggleVisible,
}: {
  obj: PlacedObject
  isSelected: boolean
  onSelect: (e: React.MouseEvent) => void
  onToggleVisible: () => void
}) {
  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className={[
        'flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left',
        isSelected ? 'border-amber-400 bg-amber-500/10' : 'border-neutral-800 bg-neutral-900 hover:bg-neutral-800',
      ].join(' ')}
    >
      <button type="button" className="min-w-0 flex-1 text-left" onClick={onSelect}>
        <div className="truncate text-sm text-neutral-100">{obj.name}</div>
        <div className="mt-1 text-[11px] text-neutral-400">
          {obj.kind === 'surface'
            ? `surface · ${obj.surface.scatterInstances?.length ?? 0} foliage`
            : `${obj.kind}${obj.kind === 'customModel' ? ' (imported)' : ''}`}
        </div>
      </button>
      <button
        type="button"
        className="rounded-md border border-neutral-700 bg-neutral-950 px-2 py-1 text-[11px] text-neutral-200 hover:bg-neutral-900"
        onClick={(e) => {
          e.stopPropagation()
          onToggleVisible()
        }}
        title="Toggle visibility"
      >
        {obj.visible === false ? 'Show' : 'Hide'}
      </button>
    </div>
  )
}


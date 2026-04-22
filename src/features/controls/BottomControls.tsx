import { useRef } from 'react'
import { useAppStore } from '@/store/store'
import { putBlob } from '@/persistence/db'

export function BottomControls() {
  const grid = useAppStore((s) => s.project.grid)
  const camera = useAppStore((s) => s.project.camera)
  const metaId = useAppStore((s) => s.project.meta.id)
  const site = useAppStore((s) => s.project.site)
  const tool = useAppStore((s) => s.ui.tool)
  const gizmoMode = useAppStore((s) => s.ui.gizmoMode)
  const setTool = useAppStore((s) => s.setTool)
  const setGizmoMode = useAppStore((s) => s.setGizmoMode)
  const updateProject = useAppStore((s) => s.updateProject)
  const groundFileRef = useRef<HTMLInputElement>(null)

  return (
    <div className="border-t border-neutral-800 bg-neutral-950">
      <div className="flex items-center justify-between px-3 py-2">
      <div className="flex items-center gap-2">
        <ToggleButton active={tool === 'select'} onClick={() => setTool('select')}>
          Select (V)
        </ToggleButton>
        <ToggleButton active={tool === 'fenceDraw'} onClick={() => setTool('fenceDraw')}>
          Fence Tool (F)
        </ToggleButton>
        <ToggleButton active={tool === 'surfaceDraw'} onClick={() => setTool('surfaceDraw')}>
          Surface (S)
        </ToggleButton>
        <ToggleButton active={tool === 'solarDraw'} onClick={() => setTool('solarDraw')}>
          Solar area (P)
        </ToggleButton>
        <div className="mx-2 h-5 w-px bg-neutral-800" />
        <ToggleButton active={gizmoMode === 'translate'} onClick={() => setGizmoMode('translate')}>
          Move (G)
        </ToggleButton>
        <ToggleButton active={gizmoMode === 'rotate'} onClick={() => setGizmoMode('rotate')}>
          Rotate (R)
        </ToggleButton>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-200">
        <input
          ref={groundFileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            const key = `groundimg_${metaId}`
            await putBlob(key, file)
            updateProject((p) => ({
              ...p,
              site: {
                ...p.site,
                groundImageBlobKey: key,
                groundImageRev: (p.site.groundImageRev ?? 0) + 1,
                groundImageWidthM: p.site.groundSizeMeters,
                groundImageHeightM: undefined,
                groundImageOffsetXM: undefined,
                groundImageOffsetZM: undefined,
                groundImageRotationYDeg: undefined,
              },
            }))
            e.target.value = ''
          }}
        />
        <button
          type="button"
          className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 hover:bg-neutral-800"
          onClick={() => groundFileRef.current?.click()}
        >
          Ground image
        </button>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            disabled={!site.groundImageBlobKey}
            checked={site.hideGroundImage === true}
            onChange={(e) =>
              updateProject((p) => ({
                ...p,
                site: { ...p.site, hideGroundImage: e.target.checked ? true : undefined },
              }))
            }
          />
          <span className={site.groundImageBlobKey ? 'text-neutral-200' : 'text-neutral-500'}>Hide ground image</span>
        </label>
        <button
          type="button"
          className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 hover:bg-neutral-800 disabled:opacity-40"
          disabled={!site.groundImageBlobKey}
          onClick={() =>
            updateProject((p) => ({
              ...p,
              site: {
                ...p.site,
                groundImageBlobKey: undefined,
                groundImageRev: (p.site.groundImageRev ?? 0) + 1,
                groundImageWidthM: undefined,
                groundImageHeightM: undefined,
                groundImageOffsetXM: undefined,
                groundImageOffsetZM: undefined,
                groundImageRotationYDeg: undefined,
                hideGroundImage: undefined,
              },
            }))
          }
        >
          Clear ground
        </button>
        <ToggleButton
          active={grid.enabled}
          onClick={() => updateProject((p) => ({ ...p, grid: { ...p.grid, enabled: !p.grid.enabled } }))}
        >
          Raster
        </ToggleButton>
        <label className="flex items-center gap-2">
          <span className="text-neutral-400">Grid</span>
          <input
            className="w-20 rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1"
            type="number"
            step={0.25}
            min={0.1}
            value={grid.sizeMeters}
            onChange={(e) => {
              const v = Number(e.target.value)
              updateProject((p) => ({ ...p, grid: { ...p.grid, sizeMeters: Number.isFinite(v) ? v : p.grid.sizeMeters } }))
            }}
          />
          <span className="text-neutral-400">m</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={grid.snapEnabled}
            onChange={(e) => updateProject((p) => ({ ...p, grid: { ...p.grid, snapEnabled: e.target.checked } }))}
          />
          Snap
        </label>
        <label className="flex items-center gap-2">
          <span className="text-neutral-400">Rot</span>
          <input
            className="w-16 rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1"
            type="number"
            step={5}
            min={0}
            value={grid.snapRotationDeg}
            onChange={(e) => {
              const v = Number(e.target.value)
              updateProject((p) => ({ ...p, grid: { ...p.grid, snapRotationDeg: Number.isFinite(v) ? v : p.grid.snapRotationDeg } }))
            }}
          />
          <span className="text-neutral-400">deg</span>
        </label>
        <ToggleButton
          active={camera.topDown}
          onClick={() => updateProject((p) => ({ ...p, camera: { ...p.camera, topDown: !p.camera.topDown } }))}
        >
          Top view
        </ToggleButton>
        <ToggleButton
          active={camera.mode === 'orthographic'}
          onClick={() => updateProject((p) => ({ ...p, camera: { ...p.camera, mode: p.camera.mode === 'orthographic' ? 'perspective' : 'orthographic' } }))}
        >
          Ortho
        </ToggleButton>
      </div>
      </div>

      {site.groundImageBlobKey ? (
        <div className="flex flex-wrap items-end gap-3 border-t border-neutral-800 px-3 pb-2 pt-2 text-[11px] text-neutral-300">
          <span className="w-full text-neutral-400">Aerial calibration — set width to a known distance from Google Earth; leave depth empty to keep image aspect (no stretch).</span>
          <label className="flex flex-col gap-0.5">
            <span>Width (m)</span>
            <input
              className="w-24 rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1 text-neutral-100"
              type="number"
              min={1}
              step={1}
              value={site.groundImageWidthM ?? site.groundSizeMeters}
              onChange={(e) => {
                const v = Number(e.target.value)
                if (!Number.isFinite(v) || v <= 0) return
                updateProject((p) => ({ ...p, site: { ...p.site, groundImageWidthM: v } }))
              }}
            />
          </label>
          <label className="flex flex-col gap-0.5">
            <span>Depth (m)</span>
            <input
              className="w-24 rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1 text-neutral-100"
              type="number"
              min={0.01}
              step={1}
              placeholder="auto"
              value={site.groundImageHeightM ?? ''}
              onChange={(e) => {
                const raw = e.target.value.trim()
                updateProject((p) => ({
                  ...p,
                  site: {
                    ...p.site,
                    groundImageHeightM: raw === '' ? undefined : Number(raw) > 0 ? Number(raw) : undefined,
                  },
                }))
              }}
            />
          </label>
          <label className="flex flex-col gap-0.5">
            <span>Offset X (m)</span>
            <input
              className="w-24 rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1 text-neutral-100"
              type="number"
              step={0.5}
              value={site.groundImageOffsetXM ?? 0}
              onChange={(e) => {
                const v = Number(e.target.value)
                updateProject((p) => ({
                  ...p,
                  site: { ...p.site, groundImageOffsetXM: Number.isFinite(v) ? v : 0 },
                }))
              }}
            />
          </label>
          <label className="flex flex-col gap-0.5">
            <span>Offset Z (m)</span>
            <input
              className="w-24 rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1 text-neutral-100"
              type="number"
              step={0.5}
              value={site.groundImageOffsetZM ?? 0}
              onChange={(e) => {
                const v = Number(e.target.value)
                updateProject((p) => ({
                  ...p,
                  site: { ...p.site, groundImageOffsetZM: Number.isFinite(v) ? v : 0 },
                }))
              }}
            />
          </label>
          <label className="flex flex-col gap-0.5">
            <span>Rotate Y (°)</span>
            <input
              className="w-20 rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1 text-neutral-100"
              type="number"
              step={1}
              value={site.groundImageRotationYDeg ?? 0}
              onChange={(e) => {
                const v = Number(e.target.value)
                updateProject((p) => ({
                  ...p,
                  site: { ...p.site, groundImageRotationYDeg: Number.isFinite(v) ? v : 0 },
                }))
              }}
            />
          </label>
        </div>
      ) : null}
    </div>
  )
}

function ToggleButton({ children, active, onClick }: { children: React.ReactNode; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={[
        'rounded-md border px-3 py-1.5 text-xs',
        active ? 'border-amber-400 bg-amber-500/10 text-amber-200' : 'border-neutral-800 bg-neutral-900 hover:bg-neutral-800',
      ].join(' ')}
    >
      {children}
    </button>
  )
}


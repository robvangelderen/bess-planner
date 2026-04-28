import { useCallback, useRef, useState } from 'react'
import { useAppStore } from '@/store/store'
import { putBlob } from '@/persistence/db'

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M9 3h6l1 2h4v2H4V5h4l1-2z" />
      <path d="M6 9h12l-1 12H7L6 9z" />
      <path d="M10 11v7M14 11v7" />
    </svg>
  )
}

function EyeVisibleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function EyeHiddenIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
      <path d="M1 1l22 22" />
    </svg>
  )
}

/** Fold state for aerial calibration panel — current browser tab only (not persisted across sessions). */
const AERIAL_CAL_EXPANDED_KEY = 'bess-planner-aerial-calibration-expanded'

function RulerIcon({ className }: { className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="4" y="3" width="5" height="18" rx="0.75" />
      <path d="M5.5 6h1M5.5 9h2M5.5 12h1M5.5 15h2M5.5 18h1" strokeLinecap="round" />
    </svg>
  )
}

export function BottomControls() {
  const grid = useAppStore((s) => s.project.grid)
  const metaId = useAppStore((s) => s.project.meta.id)
  const site = useAppStore((s) => s.project.site)
  const tool = useAppStore((s) => s.ui.tool)
  const gizmoMode = useAppStore((s) => s.ui.gizmoMode)
  const setTool = useAppStore((s) => s.setTool)
  const setGizmoMode = useAppStore((s) => s.setGizmoMode)
  const fenceDrawShowTexture = useAppStore((s) => s.ui.fenceDrawShowTexture)
  const setFenceDrawShowTexture = useAppStore((s) => s.setFenceDrawShowTexture)
  const updateProject = useAppStore((s) => s.updateProject)
  const groundFileRef = useRef<HTMLInputElement>(null)

  const [aerialCalExpanded, setAerialCalExpanded] = useState(() => {
    try {
      return sessionStorage.getItem(AERIAL_CAL_EXPANDED_KEY) !== 'false'
    } catch {
      return true
    }
  })
  const toggleAerialCalibration = useCallback(() => {
    setAerialCalExpanded((prev) => {
      const next = !prev
      try {
        sessionStorage.setItem(AERIAL_CAL_EXPANDED_KEY, String(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  return (
    <div className="border-t border-neutral-800 bg-neutral-950">
      <div className="flex items-center justify-between px-3 py-2">
      <div className="flex items-center gap-2">
        <ToggleButton active={tool === 'select'} onClick={() => setTool('select')}>
          Select (V)
        </ToggleButton>
        <div className="flex items-center gap-2">
          <ToggleButton active={tool === 'fenceDraw'} onClick={() => setTool('fenceDraw')}>
            Fence Tool (F)
          </ToggleButton>
          {tool === 'fenceDraw' ? (
            <label className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[11px] text-neutral-400">
              <input
                type="checkbox"
                checked={fenceDrawShowTexture}
                onChange={(e) => setFenceDrawShowTexture(e.target.checked)}
              />
              Show texture
            </label>
          ) : null}
        </div>
        <ToggleButton active={tool === 'surfaceDraw'} onClick={() => setTool('surfaceDraw')}>
          Surface (S)
        </ToggleButton>
        <ToggleButton active={tool === 'solarDraw'} onClick={() => setTool('solarDraw')}>
          Solar area (P)
        </ToggleButton>
        <ToggleButton
          active={tool === 'measureDraw'}
          title="Measure (M) — click again to close"
          className="px-2.5"
          onClick={() => {
            if (tool === 'measureDraw') setTool('select')
            else setTool('measureDraw')
          }}
        >
          <RulerIcon className="shrink-0" />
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
                // Keep prior aerial calibration when swapping or re-adding after remove (only default width when never set).
                groundImageWidthM: p.site.groundImageWidthM ?? p.site.groundSizeMeters,
                groundImageHeightM: p.site.groundImageHeightM,
                groundImageOffsetXM: p.site.groundImageOffsetXM,
                groundImageOffsetZM: p.site.groundImageOffsetZM,
                groundImageRotationYDeg: p.site.groundImageRotationYDeg,
              },
            }))
            e.target.value = ''
          }}
        />
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 hover:bg-neutral-800"
            onClick={() => groundFileRef.current?.click()}
          >
            Ground image
          </button>
          <button
            type="button"
            title="Remove ground image from project"
            disabled={!site.groundImageBlobKey}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-neutral-800 bg-neutral-900 text-neutral-300 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-35"
            onClick={() =>
              updateProject((p) => ({
                ...p,
                site: {
                  ...p.site,
                  groundImageBlobKey: undefined,
                  groundImageRev: (p.site.groundImageRev ?? 0) + 1,
                  // Keep width / offsets / rotation so the next image reuses the same calibration.
                  hideGroundImage: undefined,
                },
              }))
            }
          >
            <TrashIcon />
          </button>
          <button
            type="button"
            title={site.hideGroundImage === true ? 'Show ground image' : 'Hide ground image'}
            disabled={!site.groundImageBlobKey}
            className={[
              'flex h-8 w-8 items-center justify-center rounded-md border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-35',
              site.hideGroundImage === true ? 'text-amber-200/90' : 'text-neutral-300',
            ].join(' ')}
            onClick={() =>
              updateProject((p) => ({
                ...p,
                site: {
                  ...p.site,
                  hideGroundImage: p.site.hideGroundImage === true ? undefined : true,
                },
              }))
            }
          >
            {site.hideGroundImage === true ? <EyeHiddenIcon /> : <EyeVisibleIcon />}
          </button>
        </div>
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
      </div>
      </div>

      {site.groundImageBlobKey ? (
        <div className="border-t border-neutral-800 px-3 pb-2 pt-2">
          <button
            type="button"
            aria-expanded={aerialCalExpanded}
            title={aerialCalExpanded ? 'Hide aerial calibration' : 'Show aerial calibration'}
            onClick={toggleAerialCalibration}
            className="flex w-full items-center justify-between gap-2 rounded-md px-1 py-1 text-left text-[11px] font-medium text-neutral-300 hover:bg-neutral-900/80 hover:text-neutral-100"
          >
            <span>Aerial calibration</span>
            <span className="shrink-0 text-neutral-500" aria-hidden>
              {aerialCalExpanded ? '▼' : '▶'}
            </span>
          </button>
          {aerialCalExpanded ? (
            <div className="mt-2 flex flex-wrap items-end gap-3 text-[11px] text-neutral-300">
              <span className="w-full text-neutral-400">
                Set width to a known distance from Google Earth; leave depth empty to keep image aspect (no stretch).
              </span>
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
      ) : null}
    </div>
  )
}

function ToggleButton({
  children,
  active,
  onClick,
  title,
  className,
}: {
  children: React.ReactNode
  active: boolean
  onClick: () => void
  title?: string
  className?: string
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={[
        'inline-flex items-center rounded-md border px-3 py-1.5 text-xs',
        active ? 'border-amber-400 bg-amber-500/10 text-amber-200' : 'border-neutral-800 bg-neutral-900 hover:bg-neutral-800',
        className ?? '',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

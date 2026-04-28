import { useMemo } from 'react'
import { livePathLengthM, polygonAreaHectares } from '@/domain/measureGeometry'
import { useAppStore } from '@/store/store'

function fmtM(m: number): string {
  if (m < 1000) return `${m.toFixed(2)} m`
  return `${(m / 1000).toFixed(3)} km`
}

function fmtHa(ha: number): string {
  return `${ha.toFixed(4)} ha`
}

function closeThreshold(gridSize: number): number {
  return Math.max(0.45, gridSize * 1.0)
}

function MeasureHudCloseButton() {
  const setTool = useAppStore((s) => s.setTool)
  return (
    <button
      type="button"
      aria-label="Close measure"
      title="Close"
      onClick={() => setTool('select')}
      className="absolute right-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-neutral-800 hover:text-neutral-100"
    >
      <span className="text-[15px] font-light leading-none" aria-hidden>
        ×
      </span>
    </button>
  )
}

export function MeasureToolHud() {
  const tool = useAppStore((s) => s.ui.tool)
  const draft = useAppStore((s) => s.ui.measureDraft)
  const overlay = useAppStore((s) => s.ui.measureOverlay)
  const gridSize = useAppStore((s) => s.project.grid.sizeMeters)

  const thr = closeThreshold(gridSize)

  const live = useMemo(() => {
    if (tool !== 'measureDraw' || !draft) return null
    const pts = draft.points
    const preview = draft.preview
    let nearFirst = false
    if (preview && pts.length >= 3 && pts[0]) {
      const [fx, fz] = pts[0]
      nearFirst = Math.hypot(preview[0] - fx, preview[1] - fz) <= thr
    }
    const len = livePathLengthM(pts, preview, nearFirst)
    const areaPreview = nearFirst && pts.length >= 3 ? polygonAreaHectares(pts) : null
    return { len, nearFirst, areaPreview }
  }, [draft, tool, thr])

  if (tool !== 'measureDraw') return null

  if (overlay) {
    return (
      <div className="pointer-events-none absolute bottom-[4.5rem] left-1/2 z-20 w-[min(92vw,420px)] -translate-x-1/2">
        <div className="pointer-events-auto relative rounded-md border border-violet-500/40 bg-neutral-950/90 px-4 pb-3 pl-4 pr-10 pt-7 text-center text-sm text-neutral-100 shadow-lg backdrop-blur">
          <MeasureHudCloseButton />
          <div className="font-semibold text-violet-200">Measure</div>
          <div className="mt-2 text-neutral-200">
            Path length: <span className="font-mono text-amber-100">{fmtM(overlay.pathLengthM)}</span>
          </div>
          {overlay.closed && overlay.areaHa !== null ? (
            <div className="mt-1 text-neutral-200">
              Area: <span className="font-mono text-emerald-200">{fmtHa(overlay.areaHa)}</span>
            </div>
          ) : (
            <div className="mt-1 text-xs text-neutral-500">Open path — no area (close the loop for hectares).</div>
          )}
          <div className="mt-2 text-[11px] text-neutral-500">
            Click the ruler again (or press M) to leave measure mode, or click the ground to start a new path (first point clears this result).
          </div>
        </div>
      </div>
    )
  }

  if (!live) return null

  return (
    <div className="pointer-events-none absolute bottom-[4.5rem] left-1/2 z-20 w-[min(92vw,420px)] -translate-x-1/2">
      <div className="pointer-events-auto relative rounded-md border border-violet-500/35 bg-neutral-950/85 px-4 pb-3 pl-4 pr-10 pt-7 text-center text-sm text-neutral-100 shadow-lg backdrop-blur">
        <MeasureHudCloseButton />
        <div className="font-semibold text-violet-200">Measuring</div>
        <div className="mt-2 text-neutral-200">
          Path length: <span className="font-mono text-amber-100">{fmtM(live.len)}</span>
        </div>
        {live.nearFirst && live.areaPreview !== null ? (
          <div className="mt-1 text-xs text-emerald-200/90">Close on first point → area ≈ {fmtHa(live.areaPreview)}</div>
        ) : draft && draft.points.length >= 2 ? (
          <div className="mt-1 text-[11px] text-neutral-500">Enter or snap to first point (≥3 corners) to close and read area.</div>
        ) : (
          <div className="mt-1 text-[11px] text-neutral-500">Click the ground to place points. RMB finishes an open path.</div>
        )}
      </div>
    </div>
  )
}

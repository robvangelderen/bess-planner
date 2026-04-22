import { useCallback, useState } from 'react'
import { viewportCaptureApi } from '@/features/planner/viewportCapture'
import type { ViewportSnapshotFormat } from '@/features/planner/viewportCapture'
import { downloadDataUrl } from '@/utils/files'

export function ViewportSnapshotButton() {
  const [format, setFormat] = useState<ViewportSnapshotFormat>('png')

  const onSave = useCallback(() => {
    const snap = viewportCaptureApi.snapshot
    if (!snap) return
    const dataUrl = snap(format)
    const ext = format === 'jpeg' ? 'jpg' : 'png'
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
    downloadDataUrl(dataUrl, `bess-viewport-${stamp}.${ext}`)
  }, [format])

  return (
    <div className="pointer-events-none absolute right-3 top-14 z-20 flex items-center gap-1.5">
      <label className="pointer-events-auto flex items-center gap-1 rounded-md border border-neutral-800 bg-neutral-950/70 px-1.5 py-0.5 text-[10px] text-neutral-300 backdrop-blur">
        <span className="sr-only">Image format</span>
        <select
          className="max-w-[4.5rem] cursor-pointer bg-transparent text-[10px] text-neutral-200 outline-none"
          value={format}
          onChange={(e) => setFormat(e.target.value === 'jpeg' ? 'jpeg' : 'png')}
          title="Snapshot format"
        >
          <option value="png">PNG</option>
          <option value="jpeg">JPG</option>
        </select>
      </label>
      <button
        type="button"
        title="Save viewport image"
        onClick={onSave}
        className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-md border border-neutral-800 bg-neutral-950/70 text-xs text-neutral-200 hover:bg-neutral-900 backdrop-blur"
      >
        <span className="text-base leading-none" aria-hidden>
          📷
        </span>
        <span className="sr-only">Save viewport snapshot</span>
      </button>
    </div>
  )
}

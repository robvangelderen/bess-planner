import { useState } from 'react'
import { useAppStore } from '@/store/store'
import { ControlsShortcutList } from '@/features/help/ControlsShortcutList'

export function ViewportControlsHelp() {
  const [open, setOpen] = useState(false)
  const theme = useAppStore((s) => s.ui.viewportTheme)
  const orbitTarget = useAppStore((s) => s.ui.orbitTarget)
  const cameraRig = useAppStore((s) => s.ui.cameraRig)
  return (
    <div className="absolute right-3 top-3 z-20 pointer-events-none">
      <button
        className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-md border border-neutral-800 bg-neutral-950/70 text-neutral-200 hover:bg-neutral-900 backdrop-blur"
        onClick={() => setOpen((v) => !v)}
        title="Controls / settings"
      >
        <span className="text-lg leading-none">⚙</span>
      </button>

      {open ? (
        <div className="pointer-events-auto mt-2 w-[320px] rounded-md border border-neutral-800 bg-neutral-950/90 p-3 text-xs text-neutral-200 shadow-xl backdrop-blur">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Controls (3ds Max-style)</div>
            <button className="text-neutral-400 hover:text-neutral-200" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>

          <div className="mt-3">
            <ControlsShortcutList />
          </div>

          <div className="mt-4 border-t border-neutral-800 pt-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-neutral-400">Viewport</div>
            <label className="mt-2 flex items-center justify-between gap-3">
              <span className="text-neutral-300">Theme</span>
              <select
                className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-neutral-100"
                value={theme}
                onChange={(e) => {
                  // UI-only: stash on store without committing history (we'll do it directly).
                  const v = e.target.value === 'light' ? 'light' : 'dark'
                  useAppStore.setState((s) => ({ ui: { ...s.ui, viewportTheme: v } }))
                }}
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </label>
            <label className="mt-2 flex items-center justify-between gap-3">
              <span className="text-neutral-300">Orbit around</span>
              <select
                className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-neutral-100"
                value={orbitTarget}
                onChange={(e) => {
                  const v = e.target.value === 'selection' ? 'selection' : 'world'
                  useAppStore.setState((s) => ({ ui: { ...s.ui, orbitTarget: v } }))
                }}
              >
                <option value="world">World</option>
                <option value="selection">Selection</option>
              </select>
            </label>
            <label className="mt-2 flex items-center justify-between gap-3">
              <span className="text-neutral-300">Camera</span>
              <select
                className="rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-neutral-100"
                value={cameraRig}
                onChange={(e) => {
                  const v = e.target.value === 'free' ? 'free' : 'planner'
                  useAppStore.setState((s) => ({ ui: { ...s.ui, cameraRig: v } }))
                }}
              >
                <option value="planner">Planner</option>
                <option value="free">Free</option>
              </select>
            </label>
          </div>

          <div className="mt-3 text-[11px] text-neutral-400">
            Note: Exact modifier behavior varies by browser/OS; this mapping is implemented by switching controls while Alt is held.
          </div>
        </div>
      ) : null}
    </div>
  )
}


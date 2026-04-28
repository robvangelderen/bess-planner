import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '@/store/store'
import { exportProject, importProjectExport } from '@/persistence/exportImport'
import { downloadJson, pickFile, fileToText } from '@/utils/files'
import { getProject, listProjects, upsertProject } from '@/persistence/db'
import type { Id } from '@/types/domain'
import { UserSessionControls } from '@/features/auth/UserSessionControls'

export function TopBar() {
  const project = useAppStore((s) => s.project)
  const resetScene = useAppStore((s) => s.resetScene)
  const setProject = useAppStore((s) => s.setProject)
  const undo = useAppStore((s) => s.undo)
  const redo = useAppStore((s) => s.redo)
  const loadPanelRequested = useAppStore((s) => s.ui.loadPanelRequested)
  const clearLoadPanelRequest = useAppStore((s) => s.clearLoadPanelRequest)

  const [loading, setLoading] = useState(false)
  const [showLoad, setShowLoad] = useState(false)
  const [projects, setProjects] = useState<Array<{ id: Id; name: string; updatedAt: number }>>([])
  const [embedAssets, setEmbedAssets] = useState(true)
  const [confirmResetOpen, setConfirmResetOpen] = useState(false)

  useEffect(() => {
    if (!showLoad) return
    ;(async () => setProjects(await listProjects()))()
  }, [showLoad])

  useEffect(() => {
    if (!loadPanelRequested) return
    setShowLoad(true)
    clearLoadPanelRequest()
  }, [loadPanelRequested, clearLoadPanelRequest])

  const title = useMemo(() => project.meta.name, [project.meta.name])

  return (
    <div className="relative flex items-center justify-between border-b border-neutral-800 bg-neutral-950 px-3 py-2">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="truncate text-sm font-semibold">{title}</div>
        <div className="hidden shrink-0 text-xs text-neutral-400 md:block">Local-first V1</div>
      </div>

      <div className="flex flex-shrink-0 flex-wrap items-center justify-end gap-2">
        <Button onClick={() => setConfirmResetOpen(true)}>Reset</Button>
        <Button
          onClick={async () => {
            setLoading(true)
            try {
              await upsertProject(project)
            } finally {
              setLoading(false)
            }
          }}
        >
          {loading ? 'Saving…' : 'Save'}
        </Button>
        <Button onClick={() => setShowLoad((v) => !v)}>{showLoad ? 'Close' : 'Load'}</Button>
        <Button
          onClick={async () => {
            const data = await exportProject(project, { embedAssets })
            downloadJson(`${safeFilename(project.meta.name)}.bess.json`, data)
          }}
        >
          Export
        </Button>
        <Button
          onClick={async () => {
            const file = await pickFile('.json,.bess.json,application/json')
            if (!file) return
            const txt = await fileToText(file)
            const parsed = JSON.parse(txt)
            const imported = await importProjectExport(parsed)
            setProject(imported)
          }}
        >
          Import
        </Button>
        <div className="mx-1 h-5 w-px bg-neutral-800" />
        <Button onClick={undo}>Undo</Button>
        <Button onClick={redo}>Redo</Button>
        <div className="mx-1 hidden h-5 w-px bg-neutral-800 sm:block" aria-hidden />
        <UserSessionControls placement="topBar" />
      </div>

      {confirmResetOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-scene-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmResetOpen(false)
          }}
        >
          <div className="w-full max-w-md rounded-md border border-neutral-800 bg-neutral-950 p-4 shadow-xl">
            <div id="reset-scene-title" className="text-sm font-semibold text-neutral-100">
              Reset scene
            </div>
            <p className="mt-2 text-xs leading-relaxed text-neutral-300">
              Are you sure you would like to reset the scene? All placed objects will be removed. Project name, camera, grid, ground image, and
              the asset library are kept.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button onClick={() => setConfirmResetOpen(false)}>Cancel</Button>
              <Button
                onClick={() => {
                  resetScene()
                  setConfirmResetOpen(false)
                }}
              >
                Reset
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="absolute right-3 top-full z-30 mt-2 w-[520px]">
        {showLoad ? (
          <div className="rounded-md border border-neutral-800 bg-neutral-950 shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-800 px-3 py-2">
              <div className="text-sm font-semibold">Load project</div>
              <button
                type="button"
                className="text-xs text-neutral-400 hover:text-neutral-200"
                onClick={() => setShowLoad(false)}
              >
                Close
              </button>
            </div>
            <div className="p-3">
              <label className="flex items-center gap-2 text-xs text-neutral-300">
                <input type="checkbox" checked={embedAssets} onChange={(e) => setEmbedAssets(e.target.checked)} />
                Embed uploaded assets on export/import
              </label>
              <div className="mt-3 max-h-[280px] overflow-auto">
                {projects.length === 0 ? (
                  <div className="text-xs text-neutral-400">No saved projects yet.</div>
                ) : (
                  <div className="grid gap-2">
                    {projects.map((p) => (
                      <button
                        type="button"
                        key={p.id}
                        className="flex items-center justify-between rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 text-left hover:bg-neutral-800"
                        onClick={async () => {
                          const data = await getProject(p.id)
                          if (!data) return
                          setProject(data)
                          setShowLoad(false)
                        }}
                      >
                        <div>
                          <div className="text-sm text-neutral-100">{p.name}</div>
                          <div className="mt-1 text-[11px] text-neutral-400">
                            Updated {new Date(p.updatedAt).toLocaleString()}
                          </div>
                        </div>
                        <div className="text-[11px] text-neutral-500">{p.id}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function Button({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs hover:bg-neutral-800">
      {children}
    </button>
  )
}

function safeFilename(name: string) {
  return name.trim().replace(/[^\w.-]+/g, '_').slice(0, 80) || 'project'
}


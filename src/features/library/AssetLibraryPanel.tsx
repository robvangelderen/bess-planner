import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from '@/store/store'
import { setDragPayload, type DragPayload } from '@/features/library/dragPayload'
import { fetchFolderModelsManifest, type FolderModelManifestEntry } from '@/features/library/folderModels'
import { createId } from '@/domain/ids'
import { putBlob } from '@/persistence/db'

function inferAssetFormat(file: File): 'gltf' | 'fbx' {
  const n = file.name.toLowerCase()
  if (n.endsWith('.fbx')) return 'fbx'
  return 'gltf'
}

const BUILTINS: Array<{ label: string; payload: DragPayload }> = [
  { label: 'Container (10 ft)', payload: { kind: 'builtin', key: 'container_10ft' } },
  { label: 'Container (20 ft)', payload: { kind: 'builtin', key: 'container_20ft' } },
  { label: 'Container (40 ft)', payload: { kind: 'builtin', key: 'container_40ft' } },
  { label: 'Custom Container', payload: { kind: 'builtin', key: 'container_custom' } },
  { label: 'Solar Array', payload: { kind: 'builtin', key: 'solar_array' } },
  { label: 'Energy House', payload: { kind: 'builtin', key: 'energy_house' } },
  { label: 'Transformer', payload: { kind: 'builtin', key: 'transformer' } },
  { label: 'Infrastructure Block', payload: { kind: 'builtin', key: 'infrastructure' } },
  { label: 'Tree', payload: { kind: 'builtin', key: 'tree' } },
  { label: 'Bush', payload: { kind: 'builtin', key: 'bush' } },
]

export function AssetLibraryPanel() {
  const assets = useAppStore((s) => s.project.assets)
  const upsertAsset = useAppStore((s) => s.upsertAsset)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [folderModels, setFolderModels] = useState<FolderModelManifestEntry[]>([])

  const reloadFolderModels = useCallback(async () => {
    setFolderModels(await fetchFolderModelsManifest())
  }, [])

  useEffect(() => {
    void reloadFolderModels()
    const onFocus = () => void reloadFolderModels()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [reloadFolderModels])

  const uploaded = useMemo(
    () =>
      Object.values(assets)
        .filter((a) => a.source.kind === 'indexeddb')
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [assets],
  )

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-neutral-800 p-3">
        <div className="text-sm font-semibold">Asset Library</div>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            className="rounded-md border border-neutral-700 bg-neutral-900 px-2 py-1 text-xs hover:bg-neutral-800"
            onClick={() => inputRef.current?.click()}
          >
            Upload GLB / GLTF / FBX
          </button>
          <input
            ref={inputRef}
            className="hidden"
            type="file"
            accept=".glb,.gltf,.fbx,model/gltf-binary,model/gltf+json,application/octet-stream"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const assetId = createId('asset')
              const blobKey = `assetblob_${assetId}`
              await putBlob(blobKey, file)
              const now = Date.now()
              const fmt = inferAssetFormat(file)
              upsertAsset(assetId, {
                id: assetId,
                name: file.name.replace(/\.(glb|gltf|fbx)$/i, ''),
                type: fmt,
                source: { kind: 'indexeddb', blobKey },
                createdAt: now,
                updatedAt: now,
                meta: { originalFileName: file.name, sizeBytes: file.size },
              })
              e.target.value = ''
            }}
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-3">
        <SectionTitle title="Built-in" />
        <div className="mt-2 grid gap-2">
          {BUILTINS.map((b) => (
            <DraggableCard
              key={b.label}
              label={b.label}
              onDragStart={(dt) => setDragPayload(dt, b.payload)}
            />
          ))}
        </div>

        <SectionTitle title="Uploads" className="mt-5" />
        {uploaded.length === 0 ? (
          <div className="mt-2 text-xs text-neutral-400">No uploaded assets yet.</div>
        ) : (
          <div className="mt-2 grid gap-2">
            {uploaded.map((a) => (
              <DraggableCard
                key={a.id}
                label={a.name}
                subLabel={a.meta?.originalFileName}
                onDragStart={(dt) => setDragPayload(dt, { kind: 'uploaded', assetId: a.id })}
              />
            ))}
          </div>
        )}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            className="rounded-md border border-neutral-700 bg-neutral-900 px-2 py-1 text-xs hover:bg-neutral-800"
            onClick={() => void reloadFolderModels()}
          >
            Refresh Models
          </button>
        </div>
        {folderModels.length > 0 ? (
          <div className="mt-2 grid gap-2">
            {folderModels.map((m) => (
              <DraggableCard
                key={m.fileName}
                label={m.name}
                subLabel={m.fileName}
                onDragStart={(dt) =>
                  setDragPayload(dt, {
                    kind: 'folderModel',
                    fileName: m.fileName,
                    url: m.url,
                    format: m.format,
                    displayName: m.name,
                  })
                }
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

function SectionTitle({ title, className }: { title: string; className?: string }) {
  return <div className={['text-xs font-semibold uppercase tracking-wide text-neutral-400', className].filter(Boolean).join(' ')}>{title}</div>
}

function DraggableCard({
  label,
  subLabel,
  onDragStart,
}: {
  label: string
  subLabel?: string
  onDragStart: (dt: DataTransfer) => void
}) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e.dataTransfer)}
      className="cursor-grab rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 active:cursor-grabbing"
    >
      <div className="text-sm text-neutral-100">{label}</div>
      {subLabel ? <div className="mt-1 text-[11px] text-neutral-400">{subLabel}</div> : null}
    </div>
  )
}

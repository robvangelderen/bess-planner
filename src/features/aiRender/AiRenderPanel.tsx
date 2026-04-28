import { useCallback, useMemo, useState } from 'react'
import { buildSceneManifest } from '@/ai/sceneManifest'
import { requestRealisticRender, type AiRenderGeometryPasses } from '@/ai/realisticRenderClient'
import {
  buildRealisticRenderSystemPrompt,
  buildRealisticRenderUserPrompt,
  buildStructuredGeometryPassInstructions,
  REALISTIC_RENDER_NEGATIVE_PROMPT,
} from '@/ai/realisticRenderPrompt'
import {
  DEFAULT_AI_RENDER_REFERENCE_YAWS_DEG,
  viewportCaptureApi,
} from '@/features/planner/viewportCapture'
import { useAppStore } from '@/store/store'
import { downloadDataUrl } from '@/utils/files'

const LS_ENDPOINT = 'bess.aiRenderUrl'

export function AiRenderPanel() {
  const project = useAppStore((s) => s.project)
  const updateProject = useAppStore((s) => s.updateProject)

  const [endpoint, setEndpoint] = useState(() => {
    try {
      return localStorage.getItem(LS_ENDPOINT) ?? import.meta.env.VITE_AI_RENDER_URL ?? ''
    } catch {
      return import.meta.env.VITE_AI_RENDER_URL ?? ''
    }
  })
  const [strength, setStrength] = useState(0.42)
  const [multiAngleReferences, setMultiAngleReferences] = useState(true)
  const [structuredGeometryPasses, setStructuredGeometryPasses] = useState(true)
  const [highApiQuality, setHighApiQuality] = useState(false)
  const [includeManifest, setIncludeManifest] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)

  const hints = project.aiPresentation

  const manifest = useMemo(() => buildSceneManifest(project), [project])

  const persistEndpoint = useCallback((v: string) => {
    setEndpoint(v)
    try {
      if (v.trim()) localStorage.setItem(LS_ENDPOINT, v.trim())
      else localStorage.removeItem(LS_ENDPOINT)
    } catch {
      /* ignore */
    }
  }, [])

  const setGlobalMaterial = (v: string) => {
    updateProject((p) => ({
      ...p,
      aiPresentation: { ...p.aiPresentation, globalMaterialHint: v.trim() || undefined },
    }))
  }

  const setGlobalRealism = (v: string) => {
    updateProject((p) => ({
      ...p,
      aiPresentation: { ...p.aiPresentation, globalRealismHint: v.trim() || undefined },
    }))
  }

  const runRender = async () => {
    const snap = viewportCaptureApi.snapshot
    if (!snap) {
      setError('Viewport is not ready yet. Wait a moment and try again.')
      return
    }
    setBusy(true)
    setError(null)
    setResultUrl(null)
    try {
      const passFn = viewportCaptureApi.captureAiGeometryPasses
      let image = snap('png')
      let passes: AiRenderGeometryPasses | undefined

      if (structuredGeometryPasses && passFn) {
        const b = passFn('png')
        image = b.beauty
        passes = {
          depth: b.depth,
          objectId: b.objectId,
          objectMask: b.objectMask,
          normals: b.normals,
        }
      } else {
        passes = undefined
      }

      const captureRefs = viewportCaptureApi.snapshotWithReferenceYaws
      let referenceImages: string[] | undefined
      if (multiAngleReferences && captureRefs) {
        const orbitShots = captureRefs('png', [...DEFAULT_AI_RENDER_REFERENCE_YAWS_DEG])
        if (!(structuredGeometryPasses && passFn)) {
          image = orbitShots[0] ?? snap('png')
        }
        referenceImages = orbitShots.length > 1 ? orbitShots.slice(1) : undefined
      } else if (!(structuredGeometryPasses && passFn)) {
        image = snap('png')
        referenceImages = undefined
      } else {
        referenceImages = undefined
      }

      let userPrompt = buildRealisticRenderUserPrompt(manifest, hints, strength)
      if (passes) {
        userPrompt += `\n\n${buildStructuredGeometryPassInstructions()}`
      }
      const systemPrompt = buildRealisticRenderSystemPrompt()
      const out = await requestRealisticRender(endpoint, {
        image,
        passes,
        referenceImages,
        prompt: userPrompt,
        systemPrompt,
        negativePrompt: REALISTIC_RENDER_NEGATIVE_PROMPT,
        sceneManifest: includeManifest ? manifest : { omitted: true },
        strength,
        renderQualityTier: highApiQuality ? 'high' : 'standard',
      })
      setResultUrl(out)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-neutral-800 p-3">
        <div className="text-sm font-semibold">AI realistic render</div>
        <div className="mt-1 text-xs text-neutral-400">
          Optional depth / crypto-ID / object mask / normals passes give the model structured geometry truth (permit-style counts). Ground
          stays conservative; only user-placed assets are fully enhanced. Use a server-side proxy — never ship API keys in the client.
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-auto p-3 text-xs">
        <label className="block space-y-1">
          <span className="text-neutral-400">Render proxy URL (POST JSON)</span>
          <input
            className="w-full rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1.5 font-mono text-[11px] text-neutral-100"
            value={endpoint}
            onChange={(e) => persistEndpoint(e.target.value)}
            placeholder="https://your-server.example/ai/realistic-render"
            spellCheck={false}
          />
        </label>

        <div className="space-y-1">
          <div className="flex justify-between text-neutral-400">
            <span>Material / lighting strength</span>
            <span>{strength.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.05}
            max={0.95}
            step={0.01}
            value={strength}
            onChange={(e) => setStrength(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-neutral-200">
          <input
            type="checkbox"
            className="rounded border-neutral-600 bg-neutral-950"
            checked={includeManifest}
            onChange={(e) => setIncludeManifest(e.target.checked)}
          />
          Attach scene manifest (object kinds, hints, counts) to the request
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-neutral-200">
          <input
            type="checkbox"
            className="rounded border-neutral-600 bg-neutral-950"
            checked={structuredGeometryPasses}
            onChange={(e) => setStructuredGeometryPasses(e.target.checked)}
          />
          Structured geometry passes (depth, object-ID matte, object mask, normals — larger payload, best layout lock)
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-neutral-200">
          <input
            type="checkbox"
            className="rounded border-neutral-600 bg-neutral-950"
            checked={multiAngleReferences}
            onChange={(e) => setMultiAngleReferences(e.target.checked)}
          />
          Multi-angle reference captures (±22° orbit; helps lock geometry; more image tokens)
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-neutral-200">
          <input
            type="checkbox"
            className="rounded border-neutral-600 bg-neutral-950"
            checked={highApiQuality}
            onChange={(e) => setHighApiQuality(e.target.checked)}
          />
          High API quality (pricier: forces top image tier on the proxy)
        </label>

        <div className="space-y-2 rounded-md border border-neutral-800 bg-neutral-900 p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Project-wide hints</div>
          <label className="block space-y-1">
            <span className="text-neutral-400">Global material direction</span>
            <textarea
              className="min-h-[52px] w-full resize-y rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1.5 text-neutral-100"
              value={hints?.globalMaterialHint ?? ''}
              onChange={(e) => setGlobalMaterial(e.target.value)}
              placeholder="e.g. weathered industrial paint, dusty gravel, late-afternoon sun"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-neutral-400">Global realism / mood</span>
            <textarea
              className="min-h-[52px] w-full resize-y rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1.5 text-neutral-100"
              value={hints?.globalRealismHint ?? ''}
              onChange={(e) => setGlobalRealism(e.target.value)}
              placeholder="e.g. documentary drone still, subtle haze, no fantasy elements"
            />
          </label>
          <div className="text-[11px] text-neutral-500">
            Per-object <span className="text-neutral-400">Material hint</span> and <span className="text-neutral-400">Realism prompt</span>{' '}
            live in Properties → Semantic; they are merged into the scene manifest.
          </div>
        </div>

        <button
          type="button"
          disabled={busy || !endpoint.trim()}
          onClick={() => void runRender()}
          className="w-full rounded-md border border-amber-700 bg-amber-950/50 px-3 py-2 text-sm font-medium text-amber-100 hover:bg-amber-900/40 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? 'Rendering…' : 'Capture viewport & request AI render'}
        </button>

        {error ? <div className="rounded-md border border-red-900/60 bg-red-950/30 px-2 py-2 text-red-200">{error}</div> : null}

        {resultUrl ? (
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">Result</div>
            <img src={resultUrl} alt="AI render result" className="w-full rounded-md border border-neutral-800" />
            <button
              type="button"
              onClick={() => {
                const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
                downloadDataUrl(resultUrl, `bess-ai-render-${stamp}.png`)
              }}
              className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-2 py-2 text-neutral-100 hover:bg-neutral-800"
            >
              Download PNG
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

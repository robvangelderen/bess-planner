import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import OpenAI, { toFile } from 'openai'

const PORT = Number(process.env.PORT) || 8787
const JSON_LIMIT = '100mb'
const PASS_KEYS = ['depth', 'objectId', 'objectMask', 'normals']

if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'PASTE_MY_KEY_HERE') {
  console.warn('[ai-proxy] Set OPENAI_API_KEY in ai-proxy/.env before calling the API.')
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

const app = express()
app.use(
  cors({
    origin: true,
    credentials: true,
  }),
)
app.use(express.json({ limit: JSON_LIMIT }))

function parseDataUrl(dataUrl) {
  const s = String(dataUrl ?? '').trim()
  const m = /^data:([^;]+);base64,(.+)$/is.exec(s)
  if (!m) return null
  return { mime: m[1].trim(), buffer: Buffer.from(m[2], 'base64') }
}

function countStructuredPassSlots(body) {
  const p = body.passes
  if (!p || typeof p !== 'object') return 0
  let n = 0
  for (const k of PASS_KEYS) {
    if (parseDataUrl(p[k])) n++
  }
  return n
}

/** @returns {Array<{ mime: string, buffer: Buffer }>} */
function collectInputImages(body) {
  if (Array.isArray(body.images) && body.images.length > 0) {
    const out = []
    for (const u of body.images) {
      if (out.length >= 16) break
      const p = parseDataUrl(u)
      if (p) out.push(p)
    }
    return out
  }

  const primary = parseDataUrl(body.image)
  if (!primary) return []

  const out = [primary]
  const p = body.passes
  if (p && typeof p === 'object') {
    for (const key of PASS_KEYS) {
      if (out.length >= 16) break
      const parsed = parseDataUrl(p[key])
      if (parsed) out.push(parsed)
    }
  }

  const refs = Array.isArray(body.referenceImages) ? body.referenceImages : []
  for (const u of refs) {
    if (out.length >= 16) break
    const parsed = parseDataUrl(u)
    if (parsed) out.push(parsed)
  }
  return out
}

function strengthToQuality(strength) {
  const n = typeof strength === 'number' ? strength : parseFloat(strength)
  if (!Number.isFinite(n)) return 'medium'
  if (n < 0.33) return 'low'
  if (n > 0.66) return 'high'
  return 'medium'
}

function resolveApiQuality(body) {
  const tier = String(body.renderQualityTier ?? body.apiQualityTier ?? 'standard').toLowerCase()
  if (tier === 'high') return 'high'
  return strengthToQuality(body.strength)
}

function buildAlignedPackPreamble(body, totalImages) {
  if (totalImages <= 1) return ''

  const structured = countStructuredPassSlots(body)
  const refCount = totalImages - 1 - structured

  const lines = [
    `ALIGNED INPUT PACK (${totalImages} images). Same pixel dimensions; beauty + technical passes share the same principal camera.`,
    'Image 1 — Beauty (shaded RGB): SOLE AUTHORITY for output framing, perspective, crop, aspect, and composition.',
  ]

  let idx = 2
  const p = body.passes
  if (structured > 0 && p && typeof p === 'object') {
    if (parseDataUrl(p.depth)) {
      lines.push(
        `Image ${idx++} — Depth: encodes scene depth. Use only for 3D relationships and occlusion; every object silhouette must still match image 1 exactly.`,
      )
    }
    if (parseDataUrl(p.objectId)) {
      lines.push(
        `Image ${idx++} — Object-ID (crypto matte): each distinct flat color equals exactly one user-placed object instance. The number of distinct instance colors is a hard count — do not merge, split, or invent instances (e.g. four containers ⇒ four, never five).`,
      )
    }
    if (parseDataUrl(p.objectMask)) {
      lines.push(
        `Image ${idx++} — Object mask: white = user-placed equipment pixels only; black = ground / aerial / grid / helpers. Never paint new white regions; never remove white regions. Do not add new surfaces or equipment in black areas.`,
      )
    }
    if (parseDataUrl(p.normals)) {
      lines.push(
        `Image ${idx++} — Surface normals: material / lighting hints only; topology and outlines still follow image 1.`,
      )
    }
  }

  if (refCount > 0) {
    const a = idx
    const b = totalImages
    lines.push(
      `Images ${a}–${b}: extra beauty views from small orbit yaws — parallax and self-occlusion hints only. Output framing must still match image 1 only.`,
    )
  }

  return `${lines.join('\n')}\n\n`
}

function buildPrompt(body, totalImages) {
  const manifest = body.manifest ?? body.sceneManifest ?? {}
  const globalMaterialHint = String(body.globalMaterialHint ?? '')
  const globalRealismHint = String(body.globalRealismHint ?? '')
  let manifestJson
  try {
    manifestJson = JSON.stringify(manifest)
  } catch {
    manifestJson = '"[unserializable manifest]"'
  }

  const preamble = buildAlignedPackPreamble(body, totalImages)

  const base = `${preamble}Create a photorealistic industrial BESS site render.

The first input image (beauty) is the ground truth layout. Do not reinterpret it.

PERMIT-GRADE FIDELITY:
- Object-count invariant: preserve the exact number of user-placed asset instances; if the manifest lists N objects of a kind, the output must show N — never add or remove instances.
- Respect the object-ID / mask passes when provided: white / per-instance colors define where user equipment exists; black defines ground and non-asset pixels.
- Ground (mask black): keep aerial imagery or base ground functionally unchanged — no new roads, pads, berms, foundations, parking, or painted-in terrain features. Subtle texture sharpening on existing ground pixels is acceptable only.
- User equipment (mask white): photorealistic materials, lighting, wear, and metal detail are encouraged, but footprint on the ground, height, spacing, and silhouette must match the beauty frame.

STRICT RULES:
- Keep all geometry, object positions, scale and spacing identical.
- Do not add or remove objects.
- Do not change camera angle, perspective or framing relative to image 1.
- Do not add roads, cars, people, buildings, signs or extra containers.
- Preserve the exact silhouettes of all existing objects.

Enhance only:
- realistic materials
- lighting and shadows
- subtle wear and dirt
- gravel ground detail (within existing ground footprint only)
- industrial metal surfaces
- technical realism

Material direction:
${globalMaterialHint}

Realism / mood:
${globalRealismHint}

Scene manifest:
${manifestJson}`

  const extras = []
  if (body.prompt) extras.push(`Additional client instructions:\n${String(body.prompt)}`)
  if (body.systemPrompt) extras.push(`System guardrails:\n${String(body.systemPrompt)}`)
  if (body.negativePrompt) extras.push(`Avoid:\n${String(body.negativePrompt)}`)
  if (extras.length) return `${base}\n\n${extras.join('\n\n')}`
  return base
}

app.post('/ai/realistic-render', async (req, res) => {
  try {
    const body = req.body ?? {}
    const parsedList = collectInputImages(body)
    if (parsedList.length === 0) {
      return res.status(400).json({
        ok: false,
        error: 'Missing or invalid `image` (or `images[]`) data URL(s)',
      })
    }

    const imageFiles = await Promise.all(
      parsedList.map(async (parsed, i) => {
        const filename = parsed.mime.includes('jpeg') ? `input-${i}.jpg` : `input-${i}.png`
        return toFile(parsed.buffer, filename, { type: parsed.mime })
      }),
    )

    const prompt = buildPrompt(body, parsedList.length)
    const quality = resolveApiQuality(body)

    const editParams = {
      model: 'gpt-image-1',
      image: imageFiles.length === 1 ? imageFiles[0] : imageFiles,
      prompt,
      n: 1,
      quality,
      size: 'auto',
    }

    const response = await openai.images.edit(editParams)
    const b64 = response.data?.[0]?.b64_json
    if (!b64) {
      return res.status(502).json({ ok: false, error: 'OpenAI returned no image data' })
    }

    const dataUrl = `data:image/png;base64,${b64}`
    return res.json({ ok: true, image: dataUrl })
  } catch (err) {
    const message =
      err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unknown error'
    console.error('[ai-proxy] /ai/realistic-render', message)
    return res.status(500).json({ ok: false, error: message })
  }
})

app.listen(PORT, () => {
  console.log(`[ai-proxy] listening on http://localhost:${PORT}`)
  console.log(`[ai-proxy] POST http://localhost:${PORT}/ai/realistic-render (JSON body limit ${JSON_LIMIT})`)
})

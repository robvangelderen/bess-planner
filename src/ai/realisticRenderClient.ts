import { blobToDataUrl } from '@/utils/files'

export type RealisticRenderPayload = {
  /** PNG or JPEG data URL from the viewport. */
  image: string
  prompt: string
  systemPrompt: string
  negativePrompt: string
  sceneManifest: unknown
  /** 0–1; forwarded for proxies that map to model strength / CFG. */
  strength: number
}

/**
 * POST JSON to your own backend (never ship API keys in the Vite bundle).
 *
 * Request body fields:
 * - `image` — viewport PNG/JPEG data URL
 * - `prompt` — user prompt (layout-locked instructions + manifest)
 * - `systemPrompt` — short system guardrails
 * - `negativePrompt` — comma/semicolon-separated avoid list
 * - `sceneManifest` — structured scene (optional for your pipeline)
 * - `strength` — number in ~0.05–0.95 for your img2img / edit model
 *
 * Expected response (any one):
 * - `{ "image": "<data URL>" }`
 * - `{ "imageUrl": "https://..." }` (fetched client-side)
 * - Raw image body with `Content-Type: image/png` or `image/jpeg`
 */
export async function requestRealisticRender(
  endpoint: string,
  body: RealisticRenderPayload,
  opts?: { signal?: AbortSignal },
): Promise<string> {
  const url = endpoint.trim()
  if (!url) throw new Error('Missing render endpoint URL')

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: opts?.signal,
  })

  if (!res.ok) {
    const t = await res.text().catch(() => '')
    throw new Error(t || `Render request failed (${res.status})`)
  }

  const ct = res.headers.get('content-type') ?? ''
  if (ct.includes('application/json')) {
    const j = (await res.json()) as { image?: string; imageUrl?: string; error?: string }
    if (j.error) throw new Error(j.error)
    if (typeof j.image === 'string' && j.image.startsWith('data:')) return j.image
    if (typeof j.imageUrl === 'string') {
      const img = await fetch(j.imageUrl, { signal: opts?.signal })
      if (!img.ok) throw new Error('Failed to download imageUrl from response')
      return await blobToDataUrl(await img.blob())
    }
    throw new Error('JSON response must include `image` (data URL) or `imageUrl`')
  }

  return await blobToDataUrl(await res.blob())
}

import type { SceneManifest } from '@/ai/sceneManifest'
import type { AiPresentationHints } from '@/types/domain'

const MAX_MANIFEST_OBJECTS = 120

/** Hard guardrails: composition lock + forbid common hallucinations. */
export const REALISTIC_RENDER_NEGATIVE_PROMPT = [
  'adding any new object not already in the image',
  'removing or relocating visible objects',
  'vehicles, cars, trucks, buses, roads, highways, parking lots, traffic',
  'extra shipping containers, buildings, cranes, people, crowds, animals',
  'signs with readable text, logos, watermarks, UI overlays',
  'changing camera angle, zoom, crop, rotation, fisheye, lens distortion',
  'cartoon flat shading unless requested',
  'inventing new ground planes, berms, pads, foundations, or paved areas outside existing ground pixels',
  'expanding user equipment footprints beyond object-mask white regions',
].join('; ')

export function buildRealisticRenderUserPrompt(
  manifest: SceneManifest,
  hints: AiPresentationHints | undefined,
  strength01: number,
): string {
  const s = Math.min(1, Math.max(0.05, strength01))
  const trimmed = {
    ...manifest,
    objects: manifest.objects.slice(0, MAX_MANIFEST_OBJECTS),
  }
  const extra =
    manifest.objects.length > MAX_MANIFEST_OBJECTS
      ? `\n(Note: manifest truncated to ${MAX_MANIFEST_OBJECTS} objects; total count ${manifest.objectCount}.)`
      : ''

  const globalMat = hints?.globalMaterialHint?.trim()
  const globalReal = hints?.globalRealismHint?.trim()

  return [
    'Edit this single screenshot of a 3D BESS / site planning viewport.',
    'GOAL: Photorealistic materials, lighting, and surface detail ONLY.',
    'LOCKED: Pixel composition must stay identical — same objects, same silhouettes, same spacing, same ground extent, same relative sizes in frame. Treat layout as ground truth.',
    `STRENGTH ${s.toFixed(2)} (higher = richer materials/lighting but still zero layout change).`,
    globalMat ? `Whole-scene material direction: ${globalMat}` : null,
    globalReal ? `Whole-scene realism / mood direction: ${globalReal}` : null,
    'Per-object semantic hints (apply only where that object appears; do not invent new instances):',
    JSON.stringify(trimmed, null, 0),
    extra,
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function buildRealisticRenderSystemPrompt(): string {
  return [
    'You are an image editor for technical planning screenshots.',
    'Output one image with the same resolution and framing as the input.',
    'Never add elements that are not already implied by the input pixels.',
    'Never remove or move geometry; only refine appearance (PBR-like materials, shadows, subtle atmosphere).',
  ].join(' ')
}

/** Appended when the client sends depth / ID / mask / normals passes alongside the beauty frame. */
export function buildStructuredGeometryPassInstructions(): string {
  return [
    'STRUCTURED GEOMETRY PASSES (additional aligned images after the beauty frame):',
    '- Depth: encodes scene depth — use only for 3D relationships and occlusion; silhouettes must still match the beauty image pixel-for-pixel.',
    '- Object-ID (crypto matte): each distinct flat color = exactly one placed object instance in this project. Distinct color count = object instance count (permit-critical). Never merge/split instances; never introduce a new color/object.',
    '- Object mask: white = user-placed equipment pixels only; black = ground, aerial imagery, grid, helpers. Do not add new white regions; do not remove white.',
    '- Normals: surface orientation for materials only — do not change topology or outlines.',
    'Ground (mask black): keep aerial / base ground functionally the same — no new roads, pads, berms, or painted terrain features; only subtle enhancement of existing pixels.',
    'User-placed objects (mask white): richer photorealistic materials and lighting are encouraged; counts, footprints, spacing, and silhouettes must match the beauty frame.',
  ].join('\n')
}

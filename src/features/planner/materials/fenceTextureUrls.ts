/**
 * Fence textures are loaded from `public/bess-fence-textures/` (Vite serves as `/bess-fence-textures/...`).
 * Replace the PNG files there to swap diffuse / opacity without rebuilding code.
 */
const root = import.meta.env.BASE_URL || '/'
const base = `${root.endsWith('/') ? root : `${root}/`}bess-fence-textures/`

export const FENCE_DIFFUSE_TEXTURE_URL = `${base}diffuse.png`
export const FENCE_OPACITY_TEXTURE_URL = `${base}opacity.png`

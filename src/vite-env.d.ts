/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional default POST endpoint for {@link requestRealisticRender}. */
  readonly VITE_AI_RENDER_URL?: string
  /** Optional Google OAuth Web Client ID for Sign in with Google. */
  readonly VITE_GOOGLE_CLIENT_ID?: string
}


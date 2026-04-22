export const APP_NAME = 'BESS Planner'

/** Optional: create an OAuth 2.0 Client ID (Web) in Google Cloud Console and add authorized JavaScript origins (e.g. http://localhost:5173). */
export function getGoogleClientId(): string | undefined {
  const id = import.meta.env.VITE_GOOGLE_CLIENT_ID
  return typeof id === 'string' && id.trim().length > 0 ? id.trim() : undefined
}


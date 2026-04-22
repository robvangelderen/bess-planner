/** Decode Google Sign-In JWT payload (client-side display only; verify on a server for auth decisions). */
export function decodeGoogleCredentialPayload(credential: string): Record<string, unknown> | null {
  try {
    const part = credential.split('.')[1]
    if (!part) return null
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json) as Record<string, unknown>
  } catch {
    return null
  }
}

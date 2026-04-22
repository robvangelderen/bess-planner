import { GoogleOAuthProvider } from '@react-oauth/google'
import { getGoogleClientId } from '@/app/env'

export function AppGoogleProvider({ children }: { children: React.ReactNode }) {
  const clientId = getGoogleClientId()
  if (!clientId) return children
  return <GoogleOAuthProvider clientId={clientId}>{children}</GoogleOAuthProvider>
}

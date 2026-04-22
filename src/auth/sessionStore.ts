import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { decodeGoogleCredentialPayload } from '@/auth/decodeGoogleJwt'

export type SubscriptionTier = 'free' | 'pro'

export type AuthUser = {
  sub: string
  email?: string
  name?: string
  picture?: string
}

type SessionState = {
  user: AuthUser | null
  googleIdToken: string | null
  /** Reserved for paid gates (asset packs, tools). Everyone is `free` until billing exists. */
  subscriptionTier: SubscriptionTier
  setGoogleCredential: (credential: string) => void
  signOutSession: () => void
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      googleIdToken: null,
      subscriptionTier: 'free',

      setGoogleCredential: (credential: string) => {
        const payload = decodeGoogleCredentialPayload(credential)
        if (!payload) {
          set({ user: null, googleIdToken: null })
          return
        }
        const sub = typeof payload.sub === 'string' ? payload.sub : ''
        if (!sub) {
          set({ user: null, googleIdToken: null })
          return
        }
        const email = typeof payload.email === 'string' ? payload.email : undefined
        const name = typeof payload.name === 'string' ? payload.name : undefined
        const picture = typeof payload.picture === 'string' ? payload.picture : undefined
        set({
          user: { sub, email, name, picture },
          googleIdToken: credential,
        })
      },

      signOutSession: () => set({ user: null, googleIdToken: null }),
    }),
    {
      name: 'bess-planner-session',
      partialize: (s) => ({
        user: s.user,
        googleIdToken: s.googleIdToken,
        subscriptionTier: s.subscriptionTier,
      }),
    },
  ),
)

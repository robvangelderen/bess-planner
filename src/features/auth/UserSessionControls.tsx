import { googleLogout } from '@react-oauth/google'
import { GoogleLogin } from '@react-oauth/google'
import { useSessionStore } from '@/auth/sessionStore'
import { getGoogleClientId } from '@/app/env'
import type { AuthUser } from '@/auth/sessionStore'

type Placement = 'topBar' | 'welcome'

export function UserSessionControls({ placement }: { placement: Placement }) {
  const clientId = getGoogleClientId()
  const user = useSessionStore((s) => s.user)
  const setGoogleCredential = useSessionStore((s) => s.setGoogleCredential)
  const signOutSession = useSessionStore((s) => s.signOutSession)

  const onSignOut = () => {
    try {
      googleLogout()
    } catch {
      /* ignore */
    }
    signOutSession()
  }

  if (!clientId) {
    if (placement === 'welcome') {
      return (
        <p className="text-center text-[11px] text-neutral-500">
          Add <code className="rounded bg-neutral-900 px-1 py-0.5 font-mono text-[10px]">VITE_GOOGLE_CLIENT_ID</code> to your{' '}
          <code className="rounded bg-neutral-900 px-1 py-0.5 font-mono text-[10px]">.env</code> to enable Google sign-in.
        </p>
      )
    }
    return null
  }

  if (user) {
    return placement === 'welcome' ? <WelcomeSignedIn user={user} onSignOut={onSignOut} /> : <TopBarSignedIn user={user} onSignOut={onSignOut} />
  }

  return placement === 'welcome' ? (
    <div className="flex justify-center">
      <GoogleLogin
        onSuccess={(cred) => {
          if (cred.credential) setGoogleCredential(cred.credential)
        }}
        onError={() => {}}
        useOneTap={false}
        theme="filled_black"
        size="large"
        text="signin_with"
        shape="rectangular"
        width="320"
      />
    </div>
  ) : (
    <GoogleLogin
      onSuccess={(cred) => {
        if (cred.credential) setGoogleCredential(cred.credential)
      }}
      onError={() => {}}
      useOneTap={false}
      theme="filled_black"
      size="medium"
      text="signin_with"
      shape="rectangular"
    />
  )
}

function Avatar({ user, className }: { user: AuthUser; className?: string }) {
  const initial = (user.name ?? user.email ?? '?').slice(0, 1).toUpperCase()
  if (user.picture) {
    return (
      <img
        src={user.picture}
        alt=""
        className={className ?? 'h-8 w-8 rounded-full border border-neutral-600 object-cover'}
        referrerPolicy="no-referrer"
      />
    )
  }
  return (
    <div
      className={
        className ??
        'flex h-8 w-8 items-center justify-center rounded-full border border-neutral-600 bg-neutral-800 text-xs font-semibold text-neutral-200'
      }
    >
      {initial}
    </div>
  )
}

function TopBarSignedIn({ user, onSignOut }: { user: AuthUser; onSignOut: () => void }) {
  const label = user.name ?? user.email ?? 'Signed in'
  return (
    <div className="flex max-w-[min(280px,40vw)] items-center gap-2 rounded-md border border-neutral-800 bg-neutral-900/90 py-1 pl-1 pr-2">
      <Avatar user={user} className="h-8 w-8 shrink-0 rounded-full border border-neutral-600 object-cover" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-medium text-neutral-100" title={label}>
          {label}
        </div>
        {user.email && user.name ? (
          <div className="truncate text-[10px] text-neutral-500" title={user.email}>
            {user.email}
          </div>
        ) : null}
      </div>
      <button
        type="button"
        className="shrink-0 rounded border border-neutral-700 bg-neutral-950 px-2 py-1 text-[11px] text-neutral-300 hover:bg-neutral-800"
        onClick={onSignOut}
      >
        Sign out
      </button>
    </div>
  )
}

function WelcomeSignedIn({ user, onSignOut }: { user: AuthUser; onSignOut: () => void }) {
  const label = user.name ?? user.email ?? 'Signed in'
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-emerald-900/40 bg-emerald-950/20 px-5 py-4">
      <div className="text-xs font-medium uppercase tracking-wide text-emerald-400/90">Signed in</div>
      <Avatar user={user} className="h-14 w-14 rounded-full border-2 border-emerald-700/50 object-cover" />
      <div className="text-center">
        <div className="text-sm font-semibold text-neutral-100">{label}</div>
        {user.email ? <div className="mt-1 text-xs text-neutral-400">{user.email}</div> : null}
      </div>
      <button
        type="button"
        className="rounded-md border border-neutral-700 bg-neutral-900 px-4 py-2 text-xs text-neutral-200 hover:bg-neutral-800"
        onClick={onSignOut}
      >
        Sign out
      </button>
    </div>
  )
}

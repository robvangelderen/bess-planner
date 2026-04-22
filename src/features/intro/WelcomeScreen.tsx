import { useCallback, useState } from 'react'
import { useAppStore } from '@/store/store'
import { ControlsShortcutList } from '@/features/help/ControlsShortcutList'
import { UserSessionControls } from '@/features/auth/UserSessionControls'

const SESSION_DISMISS_KEY = 'bess-planner-welcome-dismissed'

export function WelcomeScreen() {
  const requestLoadPanel = useAppStore((s) => s.requestLoadPanel)
  const [visible, setVisible] = useState(() => sessionStorage.getItem(SESSION_DISMISS_KEY) !== '1')
  const [tutorialsOpen, setTutorialsOpen] = useState(false)

  const dismiss = useCallback(() => {
    sessionStorage.setItem(SESSION_DISMISS_KEY, '1')
    setVisible(false)
    setTutorialsOpen(false)
  }, [])

  if (!visible) return null

  return (
    <>
      <div
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-neutral-950/95 p-6 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(250, 204, 21, 0.15) 1px, transparent 1px),
              linear-gradient(90deg, rgba(250, 204, 21, 0.15) 1px, transparent 1px)
            `,
            backgroundSize: '48px 48px',
          }}
        />
        <div className="relative z-[1] w-full max-w-lg text-center">
          <h1 id="welcome-title" className="text-2xl font-semibold tracking-tight text-neutral-50 sm:text-3xl">
            BESS Planner
          </h1>
          <p className="mt-2 text-sm text-neutral-400">
            Site layout planning with local saves. Sign in with Google to associate projects with your account (cloud sync coming later).
          </p>

          <div className="mt-8 w-full">
            <div className="mb-3 text-center text-xs font-medium uppercase tracking-wide text-neutral-500">Sign in</div>
            <UserSessionControls placement="welcome" />
          </div>

          <p className="mx-auto mt-6 max-w-md text-center text-[11px] leading-relaxed text-neutral-500">
            <span className="text-neutral-400">Shared editing:</span> having multiple people build in the same live world is possible, but it needs a
            real-time backend (WebSockets or similar) to broadcast scene updates—Google sign-in alone does not sync the 3D scene. That can be added as
            a future phase.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-6 py-3 text-sm font-semibold text-amber-100 hover:bg-amber-500/25"
              onClick={dismiss}
            >
              Start building
            </button>
            <button
              type="button"
              className="rounded-lg border border-neutral-700 bg-neutral-900 px-6 py-3 text-sm font-medium text-neutral-100 hover:bg-neutral-800"
              onClick={() => {
                requestLoadPanel()
                dismiss()
              }}
            >
              Load project
            </button>
            <button
              type="button"
              className="rounded-lg border border-neutral-700 bg-neutral-900 px-6 py-3 text-sm font-medium text-neutral-100 hover:bg-neutral-800"
              onClick={() => setTutorialsOpen(true)}
            >
              Tutorials
            </button>
          </div>
          <p className="mt-6 text-[11px] text-neutral-500">
            This screen shows once per browser session. Refresh or open a new tab to see it again.
          </p>
        </div>
      </div>

      {tutorialsOpen ? (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tutorials-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTutorialsOpen(false)
          }}
        >
          <div className="max-h-[85vh] w-full max-w-md overflow-auto rounded-lg border border-neutral-800 bg-neutral-950 p-4 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div id="tutorials-title" className="text-sm font-semibold text-neutral-100">
                Quick tutorial — keyboard & tools
              </div>
              <button type="button" className="text-xs text-neutral-400 hover:text-neutral-200" onClick={() => setTutorialsOpen(false)}>
                Close
              </button>
            </div>
            <div className="mt-3 text-xs text-neutral-200">
              <ControlsShortcutList />
            </div>
            <p className="mt-4 text-[11px] text-neutral-500">
              In the planner, open the gear (⚙) in the top-right of the viewport for the same list plus display options.
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                className="rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs hover:bg-neutral-800"
                onClick={() => setTutorialsOpen(false)}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

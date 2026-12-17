import { BUILD_SHA } from '@/lib/build-info'

/**
 * Error reporting, without a dependency.
 *
 * A runtime crash in production was previously invisible: the ErrorBoundary
 * caught it, showed a fallback, and nobody was told. That is how the sign-in
 * failure survived — everything looked healthy from the outside.
 *
 * This records errors with the build SHA, keeps the last few in memory for
 * support (`window.__ERRORS__`), logs them, and — if `VITE_ERROR_ENDPOINT` is
 * set at build time — POSTs them there. With no endpoint configured it still
 * records and logs, so the information exists rather than vanishing.
 *
 * Deliberately dependency-free: adding a monitoring SDK is a decision for the
 * owner, not something to smuggle in behind a config flag.
 */

const MAX_KEPT = 20

export interface CapturedError {
  message: string
  stack?: string
  source: 'render' | 'window' | 'promise'
  url: string
  build: string
  at: string
}

const kept: CapturedError[] = []

/** Exposed for support: "open the console and paste window.__ERRORS__". */
declare global {
  interface Window {
    __ERRORS__?: CapturedError[]
  }
}

function endpoint(): string | undefined {
  try {
    const value = import.meta.env?.VITE_ERROR_ENDPOINT
    return typeof value === 'string' && value.length > 0 ? value : undefined
  } catch {
    return undefined
  }
}

export function reportError(
  error: unknown,
  source: CapturedError['source'] = 'window',
  extra?: Record<string, unknown>,
) {
  try {
    const err = error instanceof Error ? error : new Error(String(error))
    const entry: CapturedError = {
      message: err.message,
      stack: err.stack,
      source,
      url: typeof location !== 'undefined' ? location.href : '',
      build: BUILD_SHA,
      at: new Date().toISOString(),
    }

    kept.push(entry)
    if (kept.length > MAX_KEPT) kept.shift()
    if (typeof window !== 'undefined') window.__ERRORS__ = kept

    console.error(`[sharpoint] ${source} error (build ${BUILD_SHA}):`, err, extra ?? '')

    const url = endpoint()
    if (!url) return

    // keepalive lets the request outlive a navigation or a reload
    void fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...entry, extra }),
      keepalive: true,
    }).catch(() => {
      /* reporting must never itself throw */
    })
  } catch {
    /* a reporter that breaks the app is worse than no reporter */
  }
}

let installed = false

/** Hooks the two global failure channels. Safe to call more than once. */
export function installErrorReporting() {
  if (installed || typeof window === 'undefined') return
  installed = true

  window.addEventListener('error', (event) => {
    // resource load failures (a missing image) surface here too; those are not
    // script errors and have no message worth reporting
    if (event.error) reportError(event.error, 'window')
  })

  window.addEventListener('unhandledrejection', (event) => {
    reportError(event.reason, 'promise')
  })
}

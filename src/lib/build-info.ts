/**
 * Which build is running.
 *
 * Vercel hands the commit SHA to the build, so the deployed bundle can state its
 * own provenance. That turns "is the live site current?" — a question this
 * project answered wrongly several times by guessing — into something the page
 * reports itself: open the console, or read `window.__BUILD__`.
 */
declare const __BUILD_SHA__: string
declare const __BUILD_TIME__: string

export const BUILD_SHA = typeof __BUILD_SHA__ === 'string' ? __BUILD_SHA__ : 'dev'
export const BUILD_TIME = typeof __BUILD_TIME__ === 'string' ? __BUILD_TIME__ : 'unknown'

/** Announces the build once, and exposes it for scripts and support. */
export function announceBuild() {
  try {
    document.documentElement.dataset.build = BUILD_SHA
    ;(window as unknown as Record<string, unknown>).__BUILD__ = {
      sha: BUILD_SHA,
      builtAt: BUILD_TIME,
    }
    console.info(
      `%c[sharpoint] build ${BUILD_SHA}`,
      'color:#5b8cff;font-weight:600',
      `· built ${BUILD_TIME}`,
    )
  } catch {
    /* a build stamp must never break the app */
  }
}

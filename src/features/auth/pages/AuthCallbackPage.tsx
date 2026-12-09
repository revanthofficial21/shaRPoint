import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useSessionContext } from '@/features/profiles/hooks'
import { Button } from '@/components/ui/button'

/**
 * Landing point for email-confirmation links. Supabase exchanges the token for
 * a session, then we route the user to the right dashboard for their role.
 *
 * The timeout matters: a confirmation link that has expired, or a token exchange
 * that never completes, previously left this page spinning on "Confirming your
 * account…" indefinitely with no way forward. After a short wait it now says what
 * happened and offers a way back, rather than looking like a hung page.
 */
const GIVE_UP_AFTER_MS = 12000

export function AuthCallbackPage() {
  const { user, loading } = useAuth()
  const { capabilities, isLoading } = useSessionContext()
  const navigate = useNavigate()
  const [error, setError] = useState(false)

  useEffect(() => {
    if (loading || (user && isLoading)) return
    navigate(user ? capabilities.homePath : '/sign-in', { replace: true })
  }, [user, loading, isLoading, capabilities.homePath, navigate])

  useEffect(() => {
    const timer = window.setTimeout(() => setError(true), GIVE_UP_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [])

  /*
   * `!loading` matters: the timer starts when the page mounts, so on a slow
   * connection it can expire while the session is still being established. The
   * old guard fired anyway and told a user with a perfectly good link that it
   * had failed.
   */
  if (error && !loading && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-sm space-y-4 text-center">
          <h1 className="text-lg font-semibold">That link did not work</h1>
          <p className="text-sm text-muted-foreground">
            The confirmation link may have expired, or it may already have been used. Sign in and
            we will send you a fresh one.
          </p>
          <Button asChild>
            <Link to="/sign-in">Go to sign in</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center gap-3 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" />
      <span className="text-sm">Confirming your account…</span>
    </div>
  )
}

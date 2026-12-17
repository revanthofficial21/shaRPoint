import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader2, ShieldAlert } from 'lucide-react'
import { useAuth } from '@/features/auth/auth-context'
import { useSessionContext } from '@/features/profiles/hooks'
import type { AppRole } from '@/types/database'
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

function FullPageSpinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center gap-3 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" />
      <span className="text-sm">{label}</span>
    </div>
  )
}

/**
 * Requires a signed-in session. Authorization is resolved from the database
 * before any protected content renders.
 */
export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()
  const { status, isLoading } = useSessionContext()

  if (loading) return <FullPageSpinner label="Checking your session…" />
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />
  if (isLoading) return <FullPageSpinner label="Loading your account…" />

  if (status === 'suspended' || status === 'deactivated') {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <ShieldAlert className="mb-3 h-8 w-8 text-destructive" />
            <CardTitle>Account {status}</CardTitle>
            <CardDescription className="mt-2">
              This account is currently {status}. Contact a platform administrator if you believe
              this is a mistake.
            </CardDescription>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                window.location.href = '/sign-in'
              }}
            >
              Back to sign in
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <Outlet />
}

/** Requires at least one of the given roles. */

/**
 * Shown when the access check itself failed — the roles query errored, or the
 * database is unreachable. This must never be confused with "not authorized":
 * one means the answer is no, the other means there is no answer, and telling an
 * educator they lack access because Supabase timed out is a lie that sends them
 * hunting for a permission problem that does not exist.
 */
function AccessCheckFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="max-w-md">
        <CardContent className="pt-6">
          <ShieldAlert className="mb-3 h-8 w-8 text-amber-600" />
          <CardTitle>We could not check your access</CardTitle>
          <CardDescription className="mt-2">
            Your account is signed in, but the server did not answer when we asked what you are
            allowed to see. This is a connection or service problem, not a permissions one.
          </CardDescription>
          <Button className="mt-4" onClick={onRetry}>
            Try again
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

export function RequireRole({ allow }: { allow: AppRole[] }) {
  const { roles, isLoading, isError, refetch } = useSessionContext()

  if (isLoading) return <FullPageSpinner />
  // an unanswered check is not a denial
  if (isError) return <AccessCheckFailed onRetry={refetch} />
  const permitted = roles.some((role) => allow.includes(role))

  if (!permitted) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <ShieldAlert className="mb-3 h-8 w-8 text-destructive" />
            <CardTitle>Not authorized</CardTitle>
            <CardDescription className="mt-2">
              Your account does not have access to this area.
            </CardDescription>
            <Button asChild className="mt-4">
              <a href="/">Go home</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <Outlet />
}

/** Redirects signed-in users away from the auth pages. */
export function RedirectIfAuthenticated() {
  const { user, loading } = useAuth()
  const { capabilities, isLoading } = useSessionContext()

  if (loading || (user && isLoading)) return <FullPageSpinner />
  if (user) return <Navigate to={capabilities.homePath} replace />
  return <Outlet />
}

/**
 * Sends a signed-in user to the dashboard that belongs to their role.
 *
 * `/app` is the learner home, but every authenticated user can reach it — and
 * `SignInPage` navigates with capabilities that are still stale at that instant,
 * so a teacher or admin was landing on the learner dashboard after signing in.
 * Resolving the role here fixes both the post-sign-in redirect and a direct visit.
 */
export function RoleHome({ children }: { children: ReactNode }) {
  const { capabilities, isLoading, isError, refetch } = useSessionContext()

  if (isLoading) return <FullPageSpinner />
  if (isError) return <AccessCheckFailed onRetry={refetch} />

  if (capabilities.isAdmin) return <Navigate to="/admin" replace />
  if (capabilities.isTeacher) return <Navigate to="/teacher" replace />
  return <>{children}</>
}

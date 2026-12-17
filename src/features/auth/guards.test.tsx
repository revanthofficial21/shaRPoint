import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { RedirectIfAuthenticated, RequireAuth, RequireRole, RoleHome } from './guards'
import type { AppRole } from '@/types/database'

const state = vi.hoisted(() => ({
  auth: { user: null as { id: string } | null, loading: false },
  session: {
    status: 'active' as string,
    isLoading: false,
    roles: [] as string[],
    capabilities: { homePath: '/app' } as { homePath: string; isAdmin?: boolean; isTeacher?: boolean },
  },
}))

vi.mock('@/features/auth/auth-context', () => ({ useAuth: () => state.auth }))
vi.mock('@/features/profiles/hooks', () => ({ useSessionContext: () => state.session }))

beforeEach(() => {
  state.auth = { user: null, loading: false }
  state.session = {
    status: 'active',
    isLoading: false,
    roles: [],
    capabilities: { homePath: '/app' },
  }
})

function renderAt(path: string, element: React.ReactElement) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={element}>
          <Route path="/app" element={<div>protected content</div>} />
          <Route path="/admin" element={<div>admin content</div>} />
        </Route>
        <Route path="/sign-in" element={<div>sign in page</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireAuth', () => {
  it('shows a spinner while the session is being checked', () => {
    state.auth.loading = true
    renderAt('/app', <RequireAuth />)
    expect(screen.getByText(/checking your session/i)).toBeInTheDocument()
  })

  it('redirects an anonymous visitor to sign in', () => {
    renderAt('/app', <RequireAuth />)
    expect(screen.getByText('sign in page')).toBeInTheDocument()
    expect(screen.queryByText('protected content')).not.toBeInTheDocument()
  })

  it('renders the protected content for an active signed-in user', () => {
    state.auth.user = { id: 'u1' }
    renderAt('/app', <RequireAuth />)
    expect(screen.getByText('protected content')).toBeInTheDocument()
  })

  it('blocks a suspended account even though it is signed in', () => {
    state.auth.user = { id: 'u1' }
    state.session.status = 'suspended'
    renderAt('/app', <RequireAuth />)
    expect(screen.getByText('Account suspended')).toBeInTheDocument()
    expect(screen.queryByText('protected content')).not.toBeInTheDocument()
  })

  it('blocks a deactivated account', () => {
    state.auth.user = { id: 'u1' }
    state.session.status = 'deactivated'
    renderAt('/app', <RequireAuth />)
    expect(screen.getByText('Account deactivated')).toBeInTheDocument()
  })
})

describe('RequireRole', () => {
  it('refuses a student access to an admin area', () => {
    state.session.roles = ['student']
    renderAt('/admin', <RequireRole allow={['admin', 'owner']} />)
    expect(screen.getByText('Not authorized')).toBeInTheDocument()
    expect(screen.queryByText('admin content')).not.toBeInTheDocument()
  })

  it('admits a teacher to a teacher area', () => {
    state.session.roles = ['teacher']
    renderAt('/app', <RequireRole allow={['teacher', 'admin', 'owner'] as AppRole[]} />)
    expect(screen.getByText('protected content')).toBeInTheDocument()
  })

  it('admits an owner everywhere an admin is allowed', () => {
    state.session.roles = ['owner']
    renderAt('/admin', <RequireRole allow={['admin', 'owner']} />)
    expect(screen.getByText('admin content')).toBeInTheDocument()
  })

  it('refuses a user with no roles at all', () => {
    state.session.roles = []
    renderAt('/admin', <RequireRole allow={['admin', 'owner']} />)
    expect(screen.getByText('Not authorized')).toBeInTheDocument()
  })
})

/**
 * A pathless layout route only renders when one of its children matches, so the
 * gate has to WRAP the sign-in route rather than sit beside it — otherwise the
 * guard never runs at /sign-in and the test proves nothing.
 */
function renderAuthGate() {
  return render(
    <MemoryRouter initialEntries={['/sign-in']}>
      <Routes>
        {/* Mirrors App.tsx: the gate wraps ONLY the auth routes. The redirect
            targets are siblings — if they were children, the guard would re-run
            on the target and redirect to itself forever. */}
        <Route element={<RedirectIfAuthenticated />}>
          <Route path="/sign-in" element={<div>sign in page</div>} />
        </Route>
        <Route path="/admin" element={<div>admin content</div>} />
        <Route path="/app" element={<div>student home</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RedirectIfAuthenticated', () => {
  it('sends a signed-in admin to the admin home', () => {
    state.auth.user = { id: 'u1' }
    state.session.capabilities = { homePath: '/admin' }
    renderAuthGate()
    expect(screen.getByText('admin content')).toBeInTheDocument()
    expect(screen.queryByText('sign in page')).not.toBeInTheDocument()
  })

  it('sends a signed-in student to the student home', () => {
    state.auth.user = { id: 'u1' }
    state.session.capabilities = { homePath: '/app' }
    renderAuthGate()
    expect(screen.getByText('student home')).toBeInTheDocument()
  })

  it('lets an anonymous visitor see the auth page', () => {
    renderAuthGate()
    expect(screen.getByText('sign in page')).toBeInTheDocument()
  })
})

describe('RoleHome', () => {
  it('sends an admin to the admin dashboard rather than the learner home', () => {
    state.auth = { user: { id: 'u1' }, loading: false }
    state.session = {
      status: 'active',
      isLoading: false,
      roles: ['admin'],
      capabilities: { homePath: '/admin', isAdmin: true },
    }

    render(
      <MemoryRouter initialEntries={['/app']}>
        <Routes>
          <Route
            path="/app"
            element={
              <RoleHome>
                <div>learner home</div>
              </RoleHome>
            }
          />
          <Route path="/admin" element={<div>admin content</div>} />
          <Route path="/teacher" element={<div>teacher content</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('admin content')).toBeInTheDocument()
    expect(screen.queryByText('learner home')).not.toBeInTheDocument()
  })

  it('sends an educator to the teacher dashboard', () => {
    state.auth = { user: { id: 'u2' }, loading: false }
    state.session = {
      status: 'active',
      isLoading: false,
      roles: ['teacher'],
      capabilities: { homePath: '/teacher', isTeacher: true },
    }

    render(
      <MemoryRouter initialEntries={['/app']}>
        <Routes>
          <Route
            path="/app"
            element={
              <RoleHome>
                <div>learner home</div>
              </RoleHome>
            }
          />
          <Route path="/admin" element={<div>admin content</div>} />
          <Route path="/teacher" element={<div>teacher content</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('teacher content')).toBeInTheDocument()
  })

  it('lets a learner through to their home', () => {
    state.auth = { user: { id: 'u3' }, loading: false }
    state.session = { status: 'active', isLoading: false, roles: ['student'], capabilities: { homePath: '/app' } }

    render(
      <MemoryRouter initialEntries={['/app']}>
        <Routes>
          <Route
            path="/app"
            element={
              <RoleHome>
                <div>learner home</div>
              </RoleHome>
            }
          />
          <Route path="/admin" element={<div>admin content</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('learner home')).toBeInTheDocument()
  })
})

describe('a failed access check is not a denial', () => {
  it('tells an educator the check failed, rather than that they lack access', () => {
    state.auth = { user: { id: 't1' }, loading: false }
    state.session = {
      status: 'active',
      isLoading: false,
      roles: [],
      capabilities: { homePath: '/teacher' },
      // the roles query errored — Supabase paused, network down, RLS misconfigured
      isError: true,
      refetch: () => {},
    } as never

    render(
      <MemoryRouter initialEntries={['/teacher']}>
        <Routes>
          <Route element={<RequireRole allow={['teacher', 'admin', 'owner']} />}>
            <Route path="/teacher" element={<div>teacher dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('We could not check your access')).toBeInTheDocument()
    expect(screen.queryByText('Not authorized')).not.toBeInTheDocument()
    expect(screen.queryByText('teacher dashboard')).not.toBeInTheDocument()
  })

  it('still says "not authorized" when the check succeeded and the role is absent', () => {
    state.auth = { user: { id: 's1' }, loading: false }
    state.session = {
      status: 'active',
      isLoading: false,
      roles: ['student'],
      capabilities: { homePath: '/app' },
      isError: false,
      refetch: () => {},
    } as never

    render(
      <MemoryRouter initialEntries={['/teacher']}>
        <Routes>
          <Route element={<RequireRole allow={['teacher', 'admin', 'owner']} />}>
            <Route path="/teacher" element={<div>teacher dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Not authorized')).toBeInTheDocument()
  })

  it('does not drop an educator onto the learner dashboard when the check fails', () => {
    state.auth = { user: { id: 't2' }, loading: false }
    state.session = {
      status: 'active',
      isLoading: false,
      roles: [],
      capabilities: { homePath: '/app' },
      isError: true,
      refetch: () => {},
    } as never

    render(
      <MemoryRouter initialEntries={['/app']}>
        <Routes>
          <Route
            path="/app"
            element={
              <RoleHome>
                <div>learner home</div>
              </RoleHome>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.queryByText('learner home')).not.toBeInTheDocument()
    expect(screen.getByText('We could not check your access')).toBeInTheDocument()
  })
})

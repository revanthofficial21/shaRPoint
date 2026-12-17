import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthContext, type AuthContextValue } from '@/features/auth/auth-context'
import { SignInPage } from '@/features/auth/pages/SignInPage'

/**
 * End-to-end sign-in, through the real page.
 *
 * The component test below it proves `AuthField` forwards its ref; this proves the
 * page actually submits what was typed. Without the ref fix this received
 * `('', '')` and the form refused to submit while the boxes looked full.
 */

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/features/stats/hooks', () => ({ usePublicStats: () => ({ data: undefined }) }))
vi.mock('@/features/profiles/hooks', () => ({
  useSessionContext: () => ({
    status: 'active',
    isLoading: false,
    roles: ['student'],
    capabilities: { homePath: '/app' },
  }),
}))

function authValue(signIn: AuthContextValue['signIn']): AuthContextValue {
  const ok = async () => ({ error: null })
  return {
    session: null,
    user: null,
    loading: false,
    signIn,
    signInWithProvider: ok,
    resendConfirmation: ok,
    signUp: async () => ({ error: null, needsVerification: false }),
    signOut: async () => {},
    signOutEverywhere: ok,
    requestPasswordReset: ok,
    updatePassword: ok,
  } as AuthContextValue
}

function renderSignIn(signIn: AuthContextValue['signIn']) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={authValue(signIn)}>
        <MemoryRouter initialEntries={['/sign-in']}>
          <SignInPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

describe('SignInPage', () => {
  it('submits the typed email and password', async () => {
    const signIn = vi.fn(async () => ({ error: null }))
    renderSignIn(signIn)

    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'revanth@campus.edu' },
    })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct-horse' } })
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }))

    await waitFor(() =>
      expect(signIn).toHaveBeenCalledWith('revanth@campus.edu', 'correct-horse'),
    )
  })

  it('shows the error the provider returned instead of failing quietly', async () => {
    const signIn = vi.fn(async () => ({ error: 'Invalid login credentials' }))
    renderSignIn(signIn)

    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'revanth@campus.edu' },
    })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong-password' } })
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }))

    await waitFor(() => expect(screen.getByText('Invalid login credentials')).toBeInTheDocument())
  })

  it('offers a resend when confirmation is what blocks the sign-in', async () => {
    const signIn = vi.fn(async () => ({
      error: 'Please confirm your email address first — check your inbox for the confirmation link.',
    }))
    renderSignIn(signIn)

    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'new@campus.edu' },
    })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct-horse' } })
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }))

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: /resend confirmation email/i }),
      ).toBeInTheDocument(),
    )
  })

  it('does not offer a resend for an ordinary wrong password', async () => {
    const signIn = vi.fn(async () => ({
      error: "That email and password don't match. Check them and try again.",
    }))
    renderSignIn(signIn)

    fireEvent.change(screen.getByLabelText('Email Address'), {
      target: { value: 'new@campus.edu' },
    })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong-pass' } })
    fireEvent.click(screen.getByRole('button', { name: /^sign in$/i }))

    await waitFor(() => expect(signIn).toHaveBeenCalled())
    expect(screen.queryByRole('button', { name: /resend confirmation email/i })).toBeNull()
  })
})

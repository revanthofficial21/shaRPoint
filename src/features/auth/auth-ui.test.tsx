import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { Mail, User } from 'lucide-react'
import { AuthContext, type AuthContextValue } from '@/features/auth/auth-context'
import { AuthEmblem } from '@/features/auth/AuthEmblem'
import { AuthField, PasswordToggle } from '@/features/auth/AuthField'
import { SocialAuthButtons } from '@/features/auth/SocialAuthButtons'

/**
 * The auth UI had no tests at all — it was reviewed by eye only. These cover the
 * parts that can silently break: the label/input association, the password
 * toggle, and the social buttons reporting a provider failure instead of doing
 * nothing.
 */

const toastError = vi.fn()
vi.mock('sonner', () => ({ toast: { error: (...a: unknown[]) => toastError(...a) } }))

function authValue(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  const ok = async () => ({ error: null })
  return {
    session: null,
    user: null,
    loading: false,
    signIn: ok,
    signInWithProvider: ok,
    signUp: async () => ({ error: null, needsVerification: false }),
    signOut: async () => {},
    signOutEverywhere: ok,
    requestPasswordReset: ok,
    updatePassword: ok,
    ...overrides,
  } as AuthContextValue
}

describe('AuthField', () => {
  it('ties the label to the input, so the field has an accessible name', () => {
    render(<AuthField id="email" label="Email Address" hint="you@campus.edu" icon={Mail} />)
    // getByLabelText only matches when the label is correctly associated
    const input = screen.getByLabelText('Email Address')
    expect(input).toHaveAttribute('id', 'email')
    expect(input).toHaveAttribute('placeholder', 'you@campus.edu')
  })

  it('keeps the label when the field is filled, which a placeholder cannot', () => {
    render(<AuthField id="name" label="Full Name" icon={User} defaultValue="Revanth" />)
    expect(screen.getByLabelText('Full Name')).toHaveValue('Revanth')
  })
})

describe('PasswordToggle', () => {
  it('flips the input type between password and text', () => {
    function Harness() {
      const [shown, setShown] = useState(false)
      return (
        <>
          <input type={shown ? 'text' : 'password'} aria-label="pw" />
          <PasswordToggle shown={shown} onToggle={() => setShown((v) => !v)} />
        </>
      )
    }
    render(<Harness />)

    const input = screen.getByLabelText('pw')
    expect(input).toHaveAttribute('type', 'password')

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(input).toHaveAttribute('type', 'text')

    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(input).toHaveAttribute('type', 'password')
  })

  it('names the control by what it will do next', () => {
    render(<PasswordToggle shown onToggle={() => {}} />)
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument()
  })
})

describe('AuthEmblem', () => {
  it('renders without exposing the icon to assistive tech', () => {
    const { container } = render(<AuthEmblem icon={User} />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('SocialAuthButtons', () => {
  it('surfaces the provider error instead of failing silently', async () => {
    toastError.mockClear()
    const signInWithProvider = vi.fn(async () => ({ error: 'Provider is not enabled' }))

    render(
      <AuthContext.Provider value={authValue({ signInWithProvider })}>
        <SocialAuthButtons />
      </AuthContext.Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }))

    await waitFor(() => expect(signInWithProvider).toHaveBeenCalledWith('google'))
    await waitFor(() => expect(toastError).toHaveBeenCalledWith('Provider is not enabled'))
  })

  it('offers both providers the reference shows', () => {
    render(
      <AuthContext.Provider value={authValue()}>
        <SocialAuthButtons />
      </AuthContext.Provider>,
    )
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /continue with microsoft/i })).toBeInTheDocument()
  })
})

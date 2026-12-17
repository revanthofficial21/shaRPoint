import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { AppRole } from '@/types/database'

export interface SignUpInput {
  email: string
  password: string
  fullName: string
  /** Only student/teacher are self-selectable; the DB clamps anything else. */
  role: Extract<AppRole, 'student' | 'teacher'>
}

export interface AuthContextValue {
  session: Session | null
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (input: SignUpInput) => Promise<{ error: string | null; needsVerification: boolean }>
  /**
   * Starts a social sign-in. The provider must be enabled in the Supabase
   * dashboard first — the button cannot conjure credentials that do not exist.
   */
  signInWithProvider: (provider: 'google' | 'azure') => Promise<{ error: string | null }>
  /**
   * Re-sends the sign-up confirmation email. Supabase's built-in mailer allows
   * only a couple per hour, so this can itself be rate-limited — the caller
   * surfaces whatever comes back.
   */
  resendConfirmation: (email: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  /** Ends every session for this account, not just the current one. */
  signOutEverywhere: () => Promise<{ error: string | null }>
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>
  updatePassword: (password: string) => Promise<{ error: string | null }>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'

/**
 * Social sign-in.
 *
 * These call `supabase.auth.signInWithOAuth`, which only succeeds once the
 * provider has been enabled in the Supabase dashboard and its client id and
 * secret entered there. Until that is done Supabase returns a provider error and
 * the user is told so — the button is wired, not decorative, and it fails
 * honestly rather than silently.
 */
const PROVIDERS = [
  { id: 'google' as const, label: 'Continue with Google', mark: <GoogleMark /> },
  { id: 'azure' as const, label: 'Continue with Microsoft', mark: <MicrosoftMark /> },
]

export function SocialAuthButtons() {
  const { signInWithProvider } = useAuth()
  const [pending, setPending] = useState<'google' | 'azure' | null>(null)

  async function start(provider: 'google' | 'azure') {
    setPending(provider)
    const { error } = await signInWithProvider(provider)
    if (error) {
      toast.error(error)
      setPending(null)
    }
    // On success the browser is redirected to the provider, so nothing follows.
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-white/12" />
        <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">or</span>
        <span className="h-px flex-1 bg-white/12" />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {PROVIDERS.map((provider) => (
          <Button
            key={provider.id}
            type="button"
            variant="ghost"
            className="gap-2 border border-white/15 bg-white/[0.04] text-slate-200 hover:bg-white/[0.09] hover:text-white"
            disabled={pending !== null}
            onClick={() => void start(provider.id)}
          >
            {pending === provider.id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              provider.mark
            )}
            <span className="truncate">{provider.label}</span>
          </Button>
        ))}
      </div>
    </div>
  )
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.9Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2a7 7 0 0 1-6.6-4.8H1.4v3.1A12 12 0 0 0 12 24Z"
      />
      <path fill="#FBBC05" d="M5.4 14.5a7.2 7.2 0 0 1 0-4.6V6.8H1.4a12 12 0 0 0 0 10.7l4-3Z" />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.8l4 3.1A7 7 0 0 1 12 4.8Z"
      />
    </svg>
  )
}

function MicrosoftMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#F25022" d="M2 2h9.5v9.5H2z" />
      <path fill="#7FBA00" d="M12.5 2H22v9.5h-9.5z" />
      <path fill="#00A4EF" d="M2 12.5h9.5V22H2z" />
      <path fill="#FFB900" d="M12.5 12.5H22V22h-9.5z" />
    </svg>
  )
}

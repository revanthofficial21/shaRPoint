import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Lock, LogIn, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { useSessionContext } from '@/features/profiles/hooks'
import { AuthLayout } from './AuthLayout'
import { AuthField, PasswordToggle } from '@/features/auth/AuthField'
import { AuthEmblem } from '@/features/auth/AuthEmblem'
import { Button } from '@/components/ui/button'
import { SocialAuthButtons } from '@/features/auth/SocialAuthButtons'
import { Alert, AlertDescription } from '@/components/ui/alert'

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

type FormValues = z.infer<typeof schema>

export function SignInPage() {
  const { signIn, resendConfirmation } = useAuth()
  const { capabilities } = useSessionContext()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [lastEmail, setLastEmail] = useState('')
  const [resending, setResending] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    setLastEmail(values.email)
    const { error } = await signIn(values.email, values.password)
    if (error) {
      setFormError(error)
      return
    }
    toast.success('Signed in')
    navigate(capabilities.homePath, { replace: true })
  }

  return (
    <AuthLayout
      emblem={<AuthEmblem icon={LogIn} />}
      title="Welcome back"
      subtitle="Sign in to continue to your dashboard."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/sign-up" className="font-semibold text-sky-400 hover:text-sky-300">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        {/*
         * The confirmation mail is rate-limited by Supabase's built-in sender, so
         * it often never arrives. Without a way to ask again, the account is
         * stuck — which is exactly how "other people cannot log in" looks.
         */}
        {formError && /confirm your email/i.test(formError) && lastEmail && (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={resending}
            onClick={async () => {
              setResending(true)
              const { error } = await resendConfirmation(lastEmail)
              setResending(false)
              if (error) toast.error(error)
              else toast.success('Confirmation email sent — check your inbox.')
            }}
          >
            {resending && <Loader2 className="h-4 w-4 animate-spin" />}
            Resend confirmation email
          </Button>
        )}

        <AuthField
          id="email"
          label="Email Address"
          hint="you@campus.edu"
          icon={Mail}
          type="email"
          autoComplete="email"
          {...register('email')}
        />
        {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}

        <AuthField
          id="password"
          label="Password"
          hint="Your password"
          icon={Lock}
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          trailing={
            <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />
          }
          {...register('password')}
        />
        {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}

        <div className="text-right">
          <Link to="/forgot-password" className="text-xs text-sky-400 hover:text-sky-300">
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full gap-2 bg-gradient-to-r from-[#2f7bff] via-[#6a5cf0] to-[#a24ff0] text-white shadow-[0_10px_30px_rgba(80,110,255,.4)] hover:brightness-110"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign in
        </Button>
      </form>

      <SocialAuthButtons />
    </AuthLayout>
  )
}

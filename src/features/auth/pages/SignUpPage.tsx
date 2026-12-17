import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  User,
  UserPlus,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { AuthLayout } from './AuthLayout'
import { AuthField, PasswordToggle } from '@/features/auth/AuthField'
import { AuthEmblem } from '@/features/auth/AuthEmblem'
import { SocialAuthButtons } from '@/features/auth/SocialAuthButtons'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { cn } from '@/lib/utils'

const schema = z
  .object({
    fullName: z.string().min(2, 'Please enter your full name'),
    email: z.string().min(1, 'Email is required').email('Enter a valid email'),
    password: z.string().min(8, 'Use at least 8 characters'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    message: 'Passwords do not match',
  })

type FormValues = z.infer<typeof schema>

const roleOptions = [
  {
    value: 'student' as const,
    label: 'Learner',
    blurb: 'Join groups and coursework',
    icon: GraduationCap,
  },
  { value: 'teacher' as const, label: 'Educator', blurb: 'Manage courses and grading', icon: Users },
]

export function SignUpPage() {
  const { signUp, resendConfirmation } = useAuth()
  const [role, setRole] = useState<'student' | 'teacher'>('student')
  const [formError, setFormError] = useState<string | null>(null)
  const [verificationSent, setVerificationSent] = useState(false)
  const [signupEmail, setSignupEmail] = useState('')
  const [resending, setResending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    const { error, needsVerification } = await signUp({
      email: values.email,
      password: values.password,
      fullName: values.fullName,
      role,
    })
    if (error) {
      setFormError(error)
      toast.error(error)
      return
    }
    if (needsVerification) {
      setSignupEmail(values.email)
      setVerificationSent(true)
    }
  }

  const signInLink = (
    <span className="text-sm text-slate-400">
      Already have an account?{' '}
      <Link to="/sign-in" className="font-semibold text-sky-400 hover:text-sky-300">
        Sign In <ArrowRight className="inline h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </span>
  )

  if (verificationSent) {
    return (
      <AuthLayout
        title="Check your inbox"
        subtitle="One more step to activate your account."
        topRight={signInLink}
        emblem={<AuthEmblem icon={Mail} />}
      >
        <div className="space-y-4 text-center">
          <p className="text-sm text-slate-300">
            We sent a confirmation link to your email. Open it to finish creating your account.
          </p>
          <Button asChild className="w-full">
            <Link to="/sign-in">Go to sign in</Link>
          </Button>

          {/* the built-in sender is rate-limited, so the mail often never arrives */}
          <Button
            type="button"
            variant="ghost"
            className="w-full text-slate-300 hover:bg-white/[0.06] hover:text-white"
            disabled={resending || !signupEmail}
            onClick={async () => {
              setResending(true)
              const { error } = await resendConfirmation(signupEmail)
              setResending(false)
              if (error) toast.error(error)
              else toast.success('Confirmation email sent again — check your inbox.')
            }}
          >
            {resending && <Loader2 className="h-4 w-4 animate-spin" />}
            Resend confirmation email
          </Button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Choose how you'll be using SHARPOINT."
      topRight={signInLink}
      emblem={<AuthEmblem icon={UserPlus} />}
      footer={signInLink}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <p className="text-sm font-semibold text-white">I am joining as</p>
          <div className="grid grid-cols-2 gap-3">
            {roleOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={role === option.value}
                onClick={() => setRole(option.value)}
                className={cn(
                  'relative rounded-2xl border px-4 py-3.5 text-left transition-colors',
                  role === option.value
                    ? 'border-[#4d8dff] bg-[#0f2a63]/60 shadow-[0_0_0_1px_rgba(77,141,255,.55),0_0_26px_rgba(56,130,255,.35)]'
                    : 'border-white/12 bg-white/[0.03] hover:bg-white/[0.06]',
                )}
              >
                {role === option.value && (
                  <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-[#2f7bff] text-white">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
                <option.icon className="h-[18px] w-[18px] text-sky-300" aria-hidden="true" />
                {/* spans, not <p>: a <button> may only contain phrasing content */}
                <span className="mt-2 block text-[15px] font-semibold text-white">
                  {option.label}
                </span>
                <span className="block text-[11.5px] leading-tight text-slate-400">
                  {option.blurb}
                </span>
              </button>
            ))}
          </div>
        </div>

        <AuthField
          id="fullName"
          label="Full Name"
          hint="Enter your full name"
          icon={User}
          autoComplete="name"
          {...register('fullName')}
        />
        {errors.fullName && <p className="text-xs text-destructive">{errors.fullName.message}</p>}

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
          hint="Create a strong password"
          icon={Lock}
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          trailing={
            <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />
          }
          {...register('password')}
        />
        {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}

        <AuthField
          id="confirm"
          label="Confirm Password"
          hint="Confirm your password"
          icon={Lock}
          type={showConfirm ? 'text' : 'password'}
          autoComplete="new-password"
          trailing={
            <PasswordToggle shown={showConfirm} onToggle={() => setShowConfirm((v) => !v)} />
          }
          {...register('confirm')}
        />
        {errors.confirm && <p className="text-xs text-destructive">{errors.confirm.message}</p>}

        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-12 w-full gap-2 text-[15px] bg-gradient-to-r from-[#2f7bff] via-[#6a5cf0] to-[#a24ff0] text-white shadow-[0_10px_30px_rgba(80,110,255,.4)] hover:brightness-110"
        >
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          Create Account
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>

      </form>

      <div className="mt-5">
        <SocialAuthButtons />
      </div>
    </AuthLayout>
  )
}

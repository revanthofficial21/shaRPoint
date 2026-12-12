import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/features/auth/auth-context'
import { AuthLayout } from './AuthLayout'
import { AuthField } from '@/features/auth/AuthField'
import { AuthEmblem } from '@/features/auth/AuthEmblem'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'

const schema = z
  .object({
    password: z.string().min(8, 'Use at least 8 characters'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    message: 'Passwords do not match',
  })

type FormValues = z.infer<typeof schema>

/**
 * Reached from the password-reset email. Supabase places a recovery token in
 * the URL; the client picks it up via detectSessionInUrl, so by the time this
 * page renders the user has a short-lived session and can set a new password.
 */
export function ResetPasswordPage() {
  const { updatePassword, user } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(values: FormValues) {
    setFormError(null)
    const { error } = await updatePassword(values.password)
    if (error) {
      setFormError(error)
      return
    }
    toast.success('Password updated')
    navigate('/app', { replace: true })
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Make it something strong and unique."
      emblem={<AuthEmblem icon={Lock} />}
    >
      {!user && (
        <Alert variant="warning">
          <AlertDescription>
            This link is missing or has expired. Request a new reset email from the sign-in page.
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
        <div className="space-y-2">
          <AuthField
            id="password"
            label="New password"
            hint="At least 8 characters"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            {...register('password')}
          />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
        <div className="space-y-2">
          <AuthField
            id="confirm"
            label="Confirm password"
            hint="Repeat your new password"
            icon={Lock}
            type="password"
            autoComplete="new-password"
            {...register('confirm')}
          />
          {errors.confirm && <p className="text-xs text-destructive">{errors.confirm.message}</p>}
        </div>
        <Button type="submit" disabled={isSubmitting || !user} className="w-full gap-2 bg-gradient-to-r from-[#2f7bff] via-[#6a5cf0] to-[#a24ff0] text-white hover:brightness-110">
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Update password
        </Button>
      </form>
    </AuthLayout>
  )
}

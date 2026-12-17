import { useEffect, useState } from 'react'
import { UserAvatar } from '@/components/common/UserAvatar'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/features/auth/auth-context'
import { useSessionContext } from '@/features/profiles/hooks'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ErrorState } from '@/components/common/ErrorState'
import { Link } from 'react-router-dom'
import { ROLE_LABEL } from '@/lib/permissions'
import { toUserMessage } from '@/lib/utils'

const schema = z.object({
  full_name: z.string().min(2, 'Name is required'),
  designation: z.string().max(120).optional().default(''),
  bio: z.string().max(500).optional().default(''),
  course: z.string().max(120).optional().default(''),
  year: z.string().max(40).optional().default(''),
  github_url: z.string().url('Enter a valid URL').or(z.literal('')).optional().default(''),
  portfolio_url: z.string().url('Enter a valid URL').or(z.literal('')).optional().default(''),
  skills: z.string().optional().default(''),
})

type FormValues = z.input<typeof schema>

export function ProfilePage() {
  const { user } = useAuth()
  const { profile, isLoading, isError, refetch, capabilities, roles } = useSessionContext()
  const isStaff = capabilities.isTeacher || capabilities.isAdmin
  const queryClient = useQueryClient()
  const [uploading, setUploading] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (profile) {
      reset({
        full_name: profile.full_name,
        designation: profile.designation ?? '',
        bio: profile.bio ?? '',
        course: profile.course ?? '',
        year: profile.year ?? '',
        github_url: profile.github_url ?? '',
        portfolio_url: profile.portfolio_url ?? '',
        skills: (profile.skills ?? []).join(', '),
      })
    }
  }, [profile, reset])

  const save = useMutation({
    mutationFn: async (values: FormValues) => {
      const parsed = schema.parse(values)
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: parsed.full_name,
          designation: parsed.designation,
          bio: parsed.bio,
          course: parsed.course,
          year: parsed.year,
          github_url: parsed.github_url || null,
          portfolio_url: parsed.portfolio_url || null,
          skills: (parsed.skills ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        })
        .eq('id', user!.id)
      if (error) throw error
    },
    onSuccess: async () => {
      toast.success('Profile updated')
      await queryClient.invalidateQueries({ queryKey: ['profile', user?.id] })
      refetch()
    },
    onError: (error) => toast.error(toUserMessage(error)),
  })

  async function handleAvatar(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file || !user) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5 MB')
      return
    }

    setUploading(true)
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png'
      const path = `${user.id}/avatar.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true, contentType: file.type })
      if (uploadError) throw uploadError

      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: `${data.publicUrl}?v=${Date.now()}` })
        .eq('id', user.id)
      if (updateError) throw updateError

      toast.success('Avatar updated')
      await queryClient.invalidateQueries({ queryKey: ['profile', user.id] })
      refetch()
    } catch (error) {
      toast.error(toUserMessage(error))
    } finally {
      setUploading(false)
    }
  }

  /*
   * A failed load used to fall through to an empty form. The fields would look
   * blank rather than broken, and saving would write those blanks over real
   * profile data.
   */
  if (isError) {
    return (
      <div className="mx-auto max-w-3xl">
        <ErrorState onRetry={refetch} />
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-sm text-muted-foreground">This information is visible to your campus.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* summary — the reference puts the identity card beside the form */}
        <Card className="h-fit">
          <CardContent className="flex flex-col items-center gap-3 pt-7 text-center">
            <UserAvatar name={profile?.full_name} src={profile?.avatar_url} size={104} />

            <div className="min-w-0 space-y-0.5">
              <p className="truncate text-lg font-semibold">
                {profile?.full_name || 'Your name'}
              </p>
              <p className="truncate text-sm text-muted-foreground">{profile?.email}</p>
            </div>

            <div className="flex flex-wrap justify-center gap-1">
              {roles.map((role) => (
                <Badge key={role} variant="muted">
                  {ROLE_LABEL[role]}
                </Badge>
              ))}
            </div>

            <div className="w-full space-y-2 pt-1">
              <Button variant="outline" className="w-full gap-2" asChild disabled={uploading}>
                <label className="cursor-pointer">
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {uploading ? 'Uploading…' : 'Change photo'}
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
                </label>
              </Button>
              <p className="text-xs text-muted-foreground">PNG or JPG, up to 5 MB.</p>
              <Button variant="ghost" size="sm" className="w-full" asChild>
                <Link to="/app/settings">Account settings</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((v) => save.mutate(v, { onError: (e) => toast.error(toUserMessage(e)) }))} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="full_name">Full name</Label>
              <Input id="full_name" {...register('full_name')} />
              {errors.full_name && (
                <p className="text-xs text-destructive">{errors.full_name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea id="bio" {...register('bio')} />
            </div>

            {isStaff ? (
              <div className="space-y-2">
                <Label htmlFor="designation">Designation</Label>
                <Input
                  id="designation"
                  placeholder="e.g. Assistant Professor"
                  {...register('designation')}
                />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="course">Course</Label>
                  <Input id="course" {...register('course')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="year">Year</Label>
                  <Input id="year" {...register('year')} />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="skills">Skills (comma separated)</Label>
              <Input id="skills" {...register('skills')} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="github_url">GitHub</Label>
                <Input
                  id="github_url"
                  placeholder="https://github.com/you"
                  {...register('github_url')}
                />
                {errors.github_url && (
                  <p className="text-xs text-destructive">{errors.github_url.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="portfolio_url">Portfolio</Label>
                <Input
                  id="portfolio_url"
                  placeholder="https://you.dev"
                  {...register('portfolio_url')}
                />
                {errors.portfolio_url && (
                  <p className="text-xs text-destructive">{errors.portfolio_url.message}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => reset()} disabled={!isDirty}>
                Reset
              </Button>
              <Button type="submit" disabled={save.isPending || !isDirty}>
                {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Save changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
        </div>
      </div>
    </div>
  )
}

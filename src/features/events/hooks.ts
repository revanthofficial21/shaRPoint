import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/features/auth/auth-context'
import type { EventRow } from '@/types/database'

/**
 * Events are read as a window, not the whole table — a calendar only ever needs
 * the month it is showing, and an unbounded select would grow without limit.
 */
export function useEvents(range: { from: string; to: string }) {
  return useQuery({
    queryKey: ['events', range.from, range.to],
    queryFn: async (): Promise<EventRow[]> => {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .gte('starts_at', range.from)
        .lte('starts_at', range.to)
        .order('starts_at', { ascending: true })
      if (error) throw error
      return data ?? []
    },
  })
}

export interface NewEventInput {
  title: string
  description?: string
  location?: string
  startsAt: string
  endsAt?: string
  audience: 'all' | 'student' | 'teacher'
}

export function useCreateEvent() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: NewEventInput) => {
      if (!user) throw new Error('You must be signed in to create an event.')
      const { error } = await supabase.from('events').insert({
        title: input.title.trim(),
        description: input.description?.trim() || null,
        location: input.location?.trim() || null,
        starts_at: new Date(input.startsAt).toISOString(),
        ends_at: input.endsAt ? new Date(input.endsAt).toISOString() : null,
        audience: input.audience,
        created_by: user.id,
      })
      if (error) throw error
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] })
    },
  })
}

export function useDeleteEvent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('events').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] })
    },
  })
}

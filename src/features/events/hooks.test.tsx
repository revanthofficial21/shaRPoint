import { describe, expect, it, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useEvents } from '@/features/events/hooks'

/**
 * Data-hook tests.
 *
 * Nothing tested the query layer before, which is how a form that submitted
 * `undefined` passed every check. These pin the two behaviours the pages depend
 * on: rows come back as the page expects, and a failure surfaces as an error
 * rather than an empty list — the difference between "no events" and "we could
 * not load your events".
 */

const result = vi.hoisted(() => ({ data: null as unknown, error: null as unknown }))

vi.mock('@/integrations/supabase/client', () => {
  const builder: Record<string, unknown> = {}
  for (const method of ['select', 'order', 'gte', 'lte', 'eq']) {
    builder[method] = () => builder
  }
  ;(builder as { then: unknown }).then = (resolve: (v: unknown) => void) =>
    resolve({ data: result.data, error: result.error })

  return { supabase: { from: () => builder } }
})

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

const range = { from: '2026-12-01T00:00:00.000Z', to: '2026-12-31T23:59:59.999Z' }

describe('useEvents', () => {
  beforeEach(() => {
    result.data = null
    result.error = null
  })

  it('returns the rows the calendar renders', async () => {
    result.data = [
      {
        id: 'e1',
        title: 'Tech Fest 2027',
        description: null,
        location: 'Main auditorium',
        starts_at: '2026-12-10T04:30:00.000Z',
        ends_at: null,
        audience: 'all',
        is_published: true,
        created_by: 'u1',
        created_at: '2026-12-01T00:00:00.000Z',
      },
    ]

    const { result: hook } = renderHook(() => useEvents(range), { wrapper })

    await waitFor(() => expect(hook.current.isSuccess).toBe(true))
    expect(hook.current.data).toHaveLength(1)
    expect(hook.current.data?.[0].title).toBe('Tech Fest 2027')
  })

  it('surfaces a failure instead of pretending the calendar is empty', async () => {
    result.error = { message: 'permission denied' }

    const { result: hook } = renderHook(() => useEvents(range), { wrapper })

    await waitFor(() => expect(hook.current.isError).toBe(true))
    // the page branches on isError; an empty array here would show "nothing on
    // the calendar yet" over a genuine failure
    expect(hook.current.data).toBeUndefined()
  })
})

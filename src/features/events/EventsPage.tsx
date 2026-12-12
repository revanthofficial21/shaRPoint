import { useMemo, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, MapPin, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { useSessionContext } from '@/features/profiles/hooks'
import { useCreateEvent, useDeleteEvent, useEvents } from '@/features/events/hooks'
import type { EventRow } from '@/types/database'
import { cn, formatDateTime, toUserMessage } from '@/lib/utils'

const WEEK_START = { weekStartsOn: 1 as const }
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const EMPTY_FORM = {
  title: '',
  description: '',
  location: '',
  startsAt: '',
  endsAt: '',
  audience: 'all' as 'all' | 'student' | 'teacher',
}

/**
 * Month calendar of campus events.
 *
 * The grid is drawn from the month the cursor points at, and only that visible
 * window is queried — a calendar never needs the whole table.
 *
 * The window ends at the END of the last visible day, not its midnight. Using
 * `days[last].toISOString()` sent 00:00 of that day, which excluded every event
 * happening after midnight on the final row of the month.
 */
export function EventsPage() {
  const { capabilities } = useSessionContext()
  const [cursor, setCursor] = useState(() => new Date())
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<EventRow | null>(null)

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), WEEK_START)
    const end = endOfWeek(endOfMonth(cursor), WEEK_START)
    return eachDayOfInterval({ start, end })
  }, [cursor])

  const range = useMemo(
    () => ({
      from: days[0].toISOString(),
      to: endOfDay(days[days.length - 1]).toISOString(),
    }),
    [days],
  )

  const events = useEvents(range)
  const createEvent = useCreateEvent()
  const removeEvent = useDeleteEvent()

  // Memoised so the derived maps below are not rebuilt on every render: a bare
  // `events.data ?? []` produces a new array identity each time.
  const rows = useMemo(() => events.data ?? [], [events.data])

  const byDay = useMemo(() => {
    const map = new Map<string, EventRow[]>()
    for (const row of rows) {
      const key = format(new Date(row.starts_at), 'yyyy-MM-dd')
      const bucket = map.get(key) ?? []
      bucket.push(row)
      map.set(key, bucket)
    }
    return map
  }, [rows])

  /*
   * "Next up" must mean the next event that has not happened yet. Taking
   * `rows[0]` showed whichever event came first in the visible month, which on
   * the 20th is an event that finished on the 10th.
   */
  const nextEvent = useMemo(() => {
    const now = Date.now()
    return rows.find((row) => new Date(row.starts_at).getTime() >= now) ?? null
  }, [rows])

  const canManage = capabilities.canManageCourses
  const monthLabel = format(cursor, 'MMMM yyyy')

  function submit() {
    if (form.title.trim().length < 3) {
      toast.error('Give the event a title of at least 3 characters')
      return
    }
    if (!form.startsAt) {
      toast.error('Pick a start date and time')
      return
    }
    createEvent.mutate(
      {
        title: form.title,
        description: form.description,
        location: form.location,
        startsAt: form.startsAt,
        endsAt: form.endsAt || undefined,
        audience: form.audience,
      },
      {
        onSuccess: () => {
          toast.success('Event added to the calendar')
          setForm(EMPTY_FORM)
          setFormOpen(false)
        },
        onError: (e) => toast.error(toUserMessage(e)),
      },
    )
  }

  function confirmDelete() {
    if (!deleteTarget) return
    removeEvent.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success('Event removed')
        setDeleteTarget(null)
      },
      onError: (e) => toast.error(toUserMessage(e)),
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar & events"
        description="Everything happening on campus, in one month view."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-border/70 p-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label="Previous month"
                onClick={() => setCursor((c) => subMonths(c, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => setCursor(new Date())}
              >
                Today
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label="Next month"
                onClick={() => setCursor((c) => addMonths(c, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            {canManage && (
              <Button size="sm" onClick={() => setFormOpen(true)}>
                <Plus className="h-4 w-4" /> Create event
              </Button>
            )}
          </div>
        }
      />

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">{monthLabel}</h2>
        {events.isFetching && !events.isLoading && (
          <span className="text-xs text-muted-foreground">Updating…</span>
        )}
      </div>

      {events.isLoading && <Skeleton className="h-[420px] w-full" />}
      {events.isError && <ErrorState onRetry={() => events.refetch()} />}

      {!events.isLoading && !events.isError && (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <div className="grid grid-cols-7 border-b border-border/60 bg-muted/40">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="px-2 py-2 text-center text-xs font-semibold text-muted-foreground"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {days.map((day) => {
                const key = format(day, 'yyyy-MM-dd')
                const dayEvents = byDay.get(key) ?? []
                const outside = !isSameMonth(day, cursor)

                return (
                  <div
                    key={key}
                    className={cn(
                      'min-h-[104px] border-b border-r border-border/60 p-1.5 last:border-r-0',
                      outside && 'bg-muted/20',
                    )}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span
                        className={cn(
                          'grid h-6 w-6 place-items-center rounded-full text-xs',
                          isToday(day)
                            ? 'bg-primary font-semibold text-primary-foreground'
                            : outside
                              ? 'text-muted-foreground/50'
                              : 'text-muted-foreground',
                        )}
                      >
                        {format(day, 'd')}
                      </span>
                    </div>

                    <div className="space-y-1">
                      {dayEvents.map((event) => (
                        <div
                          key={event.id}
                          className="group flex items-start gap-1 rounded-md bg-accent px-1.5 py-1 text-[11px] leading-tight text-accent-foreground"
                          title={event.description ?? event.title}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">{event.title}</span>
                            <span className="block truncate text-[10px] opacity-70">
                              {format(new Date(event.starts_at), 'HH:mm')}
                              {event.location ? ` · ${event.location}` : ''}
                            </span>
                          </span>
                          {canManage && (
                            /*
                             * Visible on hover AND on keyboard focus. Hover-only
                             * left the control invisible to anyone tabbing
                             * through the grid.
                             */
                            <button
                              type="button"
                              aria-label={`Delete ${event.title}`}
                              className="shrink-0 rounded opacity-0 transition-opacity group-hover:opacity-70 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              onClick={() => setDeleteTarget(event)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {!events.isLoading && !events.isError && rows.length === 0 && (
        <EmptyState
          icon={CalendarDays}
          title="Nothing on the calendar yet"
          description={
            canManage
              ? 'Create the first event and it appears here for everyone in its audience.'
              : 'When staff add events, they will appear here.'
          }
        />
      )}

      {nextEvent && (
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 py-4 text-sm">
            <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
            <span className="text-muted-foreground">Next up:</span>
            <span className="font-medium">{nextEvent.title}</span>
            <span className="text-muted-foreground">{formatDateTime(nextEvent.starts_at)}</span>
          </CardContent>
        </Card>
      )}

      {/* ── create ─────────────────────────────────────────────────────────── */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create an event</DialogTitle>
            <DialogDescription>
              It goes straight onto the calendar for the audience you choose.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ev-title">Title</Label>
              <Input
                id="ev-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Tech Fest 2027"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ev-start">Starts</Label>
                <Input
                  id="ev-start"
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ev-end">Ends (optional)</Label>
                <Input
                  id="ev-end"
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="ev-location">Location</Label>
                <Input
                  id="ev-location"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Main auditorium"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ev-audience">Who sees it</Label>
                <select
                  id="ev-audience"
                  className="flex h-9 w-full rounded-lg border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={form.audience}
                  onChange={(e) =>
                    setForm({ ...form, audience: e.target.value as typeof form.audience })
                  }
                >
                  <option value="all">Everyone</option>
                  <option value="student">Learners</option>
                  <option value="teacher">Educators</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ev-description">Description (optional)</Label>
              <Textarea
                id="ev-description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="What is happening, and who should come."
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={createEvent.isPending}>
              {createEvent.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Create event
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── delete confirmation ────────────────────────────────────────────── */}
      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this event?</DialogTitle>
            <DialogDescription>
              {deleteTarget?.title} will be removed from the calendar for everyone. This cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Keep it
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={removeEvent.isPending}>
              {removeEvent.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete event
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

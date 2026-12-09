import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  FileText,
  Loader2,
  Megaphone,
  MessageSquare,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/common/EmptyState'
import { ErrorState } from '@/components/common/ErrorState'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/features/notifications/hooks'
import { cn, relativeTime, toUserMessage } from '@/lib/utils'

/**
 * Full-page notification list.
 *
 * The bell in the header shows the newest handful; this is the complete feed, so
 * a notification that scrolled past is still reachable. Icons are chosen by the
 * notification's own `type`, with a neutral bell for anything unrecognised —
 * a wrong icon is better than a missing row.
 */
const ICONS: { match: RegExp; icon: LucideIcon; tile: string }[] = [
  { match: /approv|success|complete/i, icon: CheckCircle2, tile: 'bg-tile-green/15 text-tile-green' },
  { match: /assign|grade|submission/i, icon: FileText, tile: 'bg-tile-violet/15 text-tile-violet' },
  { match: /event|deadline|reminder|due/i, icon: CalendarClock, tile: 'bg-tile-purple/15 text-tile-purple' },
  { match: /message|chat/i, icon: MessageSquare, tile: 'bg-tile-sky/15 text-tile-sky' },
  { match: /announce|post|opportunit/i, icon: Megaphone, tile: 'bg-tile-amber/15 text-tile-amber' },
]

function iconFor(type: string) {
  return ICONS.find((entry) => entry.match.test(type)) ?? {
    icon: Bell,
    tile: 'bg-tile-blue/15 text-tile-blue',
  }
}

export function NotificationsPage() {
  const notifications = useNotifications(60)
  const markOne = useMarkNotificationRead()
  const markAll = useMarkAllNotificationsRead()

  const rows = notifications.data ?? []
  const unread = rows.filter((row) => !row.is_read).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Everything that has happened on your account."
        actions={
          <Button
            variant="outline"
            size="sm"
            disabled={unread === 0 || markAll.isPending}
            onClick={() =>
              markAll.mutate(undefined, { onError: (e) => toast.error(toUserMessage(e)) })
            }
          >
            {markAll.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Mark all as read
          </Button>
        }
      />

      {notifications.isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      )}

      {notifications.isError && <ErrorState onRetry={() => notifications.refetch()} />}

      {!notifications.isLoading && !notifications.isError && rows.length === 0 && (
        <EmptyState
          icon={Bell}
          title="Nothing yet"
          description="Assignments, grades and announcements will show up here."
        />
      )}

      {rows.length > 0 && (
        <Card>
          <CardContent className="divide-y divide-border/60 p-0">
            {rows.map((row) => {
              const { icon: Icon, tile } = iconFor(row.type)
              const body = (
                <>
                  <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full', tile)}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        'block truncate text-sm',
                        row.is_read ? 'text-muted-foreground' : 'font-semibold text-foreground',
                      )}
                    >
                      {row.title}
                    </span>
                    {row.body && (
                      <span className="block truncate text-xs text-muted-foreground">{row.body}</span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {relativeTime(row.created_at)}
                  </span>
                </>
              )

              const className = cn(
                'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors',
                row.is_read ? 'hover:bg-muted/50' : 'bg-accent/40 hover:bg-accent/70',
              )

              // Mark as read on the way out, so the bell's count matches the list.
              const onClick = () => {
                if (!row.is_read) {
                  markOne.mutate(row.id, { onError: (e) => toast.error(toUserMessage(e)) })
                }
              }

              return row.link ? (
                <Link key={row.id} to={row.link} className={className} onClick={onClick}>
                  {body}
                </Link>
              ) : (
                <button key={row.id} type="button" className={className} onClick={onClick}>
                  {body}
                </button>
              )
            })}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

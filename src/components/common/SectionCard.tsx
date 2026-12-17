import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

/**
 * A titled content card, the block every dashboard is built from.
 *
 * The dashboards each hand-rolled `<Card><CardHeader><CardTitle…>` and drifted:
 * some had an icon, some a trailing action, some a description, and the header
 * spacing differed between them. This fixes one shape so the pages read alike.
 */
export function SectionCard({
  title,
  description,
  icon: Icon,
  iconClassName,
  action,
  children,
  className,
  contentClassName,
}: {
  title: string
  description?: string
  icon?: LucideIcon
  /** Tone for the icon, e.g. `text-tile-sky`. */
  iconClassName?: string
  /** Trailing control in the header, usually a "View all" link. */
  action?: ReactNode
  children: ReactNode
  className?: string
  contentClassName?: string
}) {
  return (
    <Card className={className}>
      <CardHeader className="space-y-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              {Icon && (
                <Icon
                  className={cn('h-4 w-4 shrink-0', iconClassName)}
                  aria-hidden="true"
                />
              )}
              <span className="truncate">{title}</span>
            </CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      </CardHeader>
      <CardContent className={contentClassName}>{children}</CardContent>
    </Card>
  )
}

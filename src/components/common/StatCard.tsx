import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/**
 * Tile hues are independent of the accent preset — a dashboard where every icon
 * wears the brand colour is unreadable. These are the six saturated tones from
 * the design reference.
 */
export type TileTone = 'blue' | 'violet' | 'sky' | 'green' | 'amber' | 'pink' | 'purple'

const TONES: Record<TileTone, string> = {
  blue: 'bg-tile-blue/15 text-tile-blue',
  violet: 'bg-tile-violet/15 text-tile-violet',
  sky: 'bg-tile-sky/15 text-tile-sky',
  green: 'bg-tile-green/15 text-tile-green',
  amber: 'bg-tile-amber/15 text-tile-amber',
  pink: 'bg-tile-pink/15 text-tile-pink',
  purple: 'bg-tile-purple/15 text-tile-purple',
}

/**
 * One figure per tile, with a saturated medallion so a row of statistics is
 * scannable at a glance. `tabular-nums` stops digits jittering as counts change.
 */
export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = 'blue',
  isLoading,
}: {
  label: string
  value: number | string | undefined
  icon: LucideIcon
  hint?: string
  tone?: TileTone
  isLoading?: boolean
}) {
  return (
    <Card className="overflow-hidden transition-colors hover:border-primary/40">
      <CardContent className="flex items-center gap-2.5 px-3.5 py-3.5 sm:gap-3 sm:px-6 sm:py-6">
        <span
          className={cn(
            'ring-hairline grid h-9 w-9 shrink-0 place-items-center rounded-xl sm:h-11 sm:w-11',
            TONES[tone],
          )}
        >
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
        </span>

        <div className="min-w-0 space-y-0.5">
          {/* two lines on a phone, one on desktop: truncating a two-word label
              to "Pending Assign…" reads as broken */}
          <p className="text-[11px] font-medium leading-tight text-muted-foreground line-clamp-2 sm:truncate sm:text-xs sm:leading-normal">
            {label}
          </p>
          {isLoading ? (
            <Skeleton className="h-7 w-14" />
          ) : (
            /*
             * `undefined` means the figure is unknown — the query failed or has
             * not run. Rendering 0 there states something false: "you have no
             * courses" is a different claim from "we could not count them".
             * A genuine zero is passed as 0 and still renders as 0.
             */
            <p className="text-lg font-bold tabular-nums tracking-tight sm:text-2xl">
              {value === undefined ? '—' : value}
            </p>
          )}
          {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

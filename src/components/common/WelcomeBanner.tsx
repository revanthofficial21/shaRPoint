import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ArrowRight, GraduationCap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * The blue welcome band that heads every dashboard in the design reference.
 *
 * It is decoration plus one real action — nothing on it claims a fact. The
 * illustration is drawn rather than shipped as an image so it costs no bytes and
 * scales cleanly on a phone.
 */
export function WelcomeBanner({
  title,
  subtitle,
  action,
  illustration: Illustration = GraduationCap,
  meta,
  className,
}: {
  title: string
  subtitle: string
  action?: { label: string; to: string }
  illustration?: LucideIcon
  /** Status badges, rendered inside the band rather than orphaned below it. */
  meta?: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        'relative isolate overflow-hidden rounded-2xl bg-gradient-to-r from-primary via-primary to-tile-sky p-4 text-primary-foreground shadow-sm sm:p-7',
        className,
      )}
    >
      {/* soft light sweep, so the flat gradient reads as depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_120%_at_100%_0%,rgba(255,255,255,0.28),transparent_55%)]"
      />
      <Illustration
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 rotate-[-8deg] text-white/20 sm:-right-6 sm:-top-6 sm:h-48 sm:w-48"
      />

      {meta && <div className="relative z-10 mb-3 flex flex-wrap items-center gap-2">{meta}</div>}

      <div className="relative z-10 max-w-[82%] space-y-1.5 sm:max-w-lg">
        <h1 className="text-lg font-bold leading-tight tracking-tight sm:text-2xl">{title}</h1>
        <p className="text-[13px] leading-snug text-primary-foreground/85 sm:text-sm">{subtitle}</p>
        {action && (
          <div className="pt-2">
            <Button asChild size="sm" variant="secondary" className="gap-1.5 font-semibold">
              <Link to={action.to}>
                {action.label}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}

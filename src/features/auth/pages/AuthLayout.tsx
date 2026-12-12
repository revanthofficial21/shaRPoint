import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Cloud, GraduationCap, Rocket, UsersRound, BookOpen } from 'lucide-react'
import { usePublicStats } from '@/features/stats/hooks'

/**
 * Shared split layout for the auth pages.
 *
 * The brand panel carries the same promise as the landing hero, so someone
 * arriving from it recognises where they are. Its community line uses the real
 * platform count when the statistics endpoint answers, and falls back to a
 * sentence with no number rather than inventing one.
 */
const CHIPS = [
  { label: 'Collaborative Learning', icon: UsersRound },
  { label: 'Smart Resources', icon: BookOpen },
  { label: 'Events & Activities', icon: CalendarDays },
  { label: 'Cloud Access', icon: Cloud },
]

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}) {
  const { data: stats } = usePublicStats()
  const people = stats ? (stats.students ?? 0) + (stats.teachers ?? 0) : 0

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.15fr_1fr]">
      {/* ── brand panel ──────────────────────────────────────────────────── */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#040b22] p-10 lg:flex xl:p-12">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[url('/avatars/campus-hero.webp')] bg-cover bg-center opacity-45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#030a1e]/95 via-[#040b22]/80 to-[#040b22]/40"
        />

        <Link
          to="/"
          className="relative flex items-center gap-3 font-semibold tracking-tight text-white"
        >
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-foreground shadow-lg">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-lg font-extrabold">SHARPOINT</span>
            <span className="text-[11px] font-normal tracking-wide text-slate-300">
              Learn · Collaborate · Grow
            </span>
          </span>
        </Link>

        <div className="relative max-w-xl space-y-5">
          <h2 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white xl:text-5xl">
            One Campus.
            <br />
            Infinite{' '}
            <span className="bg-gradient-to-r from-[#3fa9ff] via-[#8f7bff] to-[#d178f7] bg-clip-text text-transparent">
              Possibilities.
            </span>
          </h2>
          <p className="text-base text-slate-300">
            Connect Minds. Share Knowledge. Build Your Future.
          </p>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {CHIPS.map(({ label, icon: Icon }) => (
              <span
                key={label}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-medium text-slate-200 backdrop-blur-sm"
              >
                <Icon className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="relative inline-flex items-center gap-2.5 self-start rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-slate-200 backdrop-blur-sm">
          <Rocket className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          {people > 0
            ? `Join ${people.toLocaleString('en-IN')} learners and educators already here.`
            : 'Join a growing community of learners and educators.'}
        </div>
      </div>

      {/* ── form panel ───────────────────────────────────────────────────── */}
      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-6">
          <Link to="/" className="mb-2 flex items-center gap-2 font-semibold lg:hidden">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </span>
            SHARPOINT
          </Link>

          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>

          {children}

          {footer && <div className="text-sm text-muted-foreground">{footer}</div>}
        </div>
      </div>
    </div>
  )
}

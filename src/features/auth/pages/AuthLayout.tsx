import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Cloud, GraduationCap, Rocket, UsersRound, BookOpen } from 'lucide-react'
import { usePublicStats } from '@/features/stats/hooks'

/**
 * Shared split layout for the auth pages, built to the design reference: a dark
 * page, the campus artwork behind the brand panel, and the form inside a glowing
 * card on the right.
 *
 * The community line uses the real platform count when the statistics endpoint
 * answers, and a sentence with no number when it does not — never an invented
 * figure.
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
  topRight,
  emblem,
}: {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
  /** Rendered at the page's top-right, outside the card — as the reference does. */
  topRight?: ReactNode
  /** The circular emblem above the card's title. */
  emblem?: ReactNode
}) {
  const { data: stats } = usePublicStats()
  const people = stats ? (stats.students ?? 0) + (stats.teachers ?? 0) : 0

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#040a1f]">
      {/* artwork spans the whole page; the panels sit on top of it */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[url('/avatars/campus-hero.webp')] bg-cover bg-center [filter:brightness(1.18)_saturate(1.1)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#040b22]/62 via-[#04102b]/40 to-[#04102b]/18"
      />
      {/* A warm multiply trims blue specifically. The artwork is a night image and
          runs blue-heavy; the reference is a warmer, lighter campus. Multiplying by
          a warm off-white cuts blue ~26% and green ~11% while leaving red alone,
          which lands on the reference's tone. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#ffe3bd] mix-blend-multiply"
      />

      {topRight && (
        <div className="relative z-10 hidden justify-end px-10 pt-8 lg:flex">{topRight}</div>
      )}

      <div className="relative z-10 grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
        {/* ── brand panel ────────────────────────────────────────────────── */}
        <div className="hidden flex-col p-10 lg:flex xl:p-14">
          {/* the student illustration sits at the foot of the panel, as in the reference */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-[3%] h-[42%] w-[44%] bg-[url('/avatars/campus-student-hero.webp')] bg-contain bg-left-bottom bg-no-repeat opacity-95"
          />
          {/* a soft scrim under the copy only, so the brighter artwork does not wash
              out the headline and subhead */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_65%_at_18%_42%,rgba(3,8,26,.72),transparent_72%)]"
          />
          <Link to="/" className="relative z-10 flex items-center gap-3 text-white">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-[0_10px_30px_rgba(47,107,255,.45)]">
              <GraduationCap className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-xl font-extrabold tracking-tight">SHARPOINT</span>
              <span className="text-[11px] font-normal tracking-wide text-slate-300">
                Learn · Collaborate · Grow
              </span>
            </span>
          </Link>

          <div className="relative z-10 mt-12 max-w-[860px] space-y-5">
            <h2 className="text-4xl font-extrabold leading-[1.06] tracking-tight text-white xl:text-[68px]">
              One Campus.
              <br />
              Infinite{' '}
              <span className="bg-gradient-to-r from-[#3fa9ff] via-[#8f7bff] to-[#d178f7] bg-clip-text text-transparent">
                Possibilities.
              </span>
            </h2>
            <p className="text-xl text-slate-200 [text-shadow:0_2px_14px_rgba(2,6,20,.85)]">
              Connect Minds. Share Knowledge. Build Your Future.
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              {CHIPS.map(({ label, icon: Icon }) => (
                <span
                  key={label}
                  className="inline-flex w-[142px] flex-col items-center gap-2 rounded-2xl border border-white/12 bg-white/[0.07] px-2 py-4 text-center text-[12.5px] font-medium leading-snug text-slate-100 backdrop-blur-sm"
                >
                  <Icon className="h-6 w-6 text-sky-300" aria-hidden="true" />
                  {label}
                </span>
              ))}
            </div>
          </div>

          <div className="relative z-10 mt-auto inline-flex items-center gap-2.5 self-start rounded-2xl border border-sky-400/30 bg-[#0a1733]/95 px-4 py-3 text-sm text-slate-100 shadow-[0_10px_30px_rgba(2,8,26,.6)]">
            <Rocket className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            {people > 0
              ? `Join ${people.toLocaleString('en-IN')} learners and educators already here.`
              : 'Join a growing community of learners and educators.'}
          </div>
        </div>

        {/* ── form card ──────────────────────────────────────────────────── */}
        <div className="flex items-center justify-center p-5 sm:p-8">
          <div className="w-full max-w-[620px] rounded-3xl border border-sky-400/25 bg-[#081229]/95 p-6 shadow-[0_0_70px_rgba(56,130,255,.22)] sm:p-9">
            <Link to="/" className="mb-6 flex items-center gap-2 font-semibold text-white lg:hidden">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
              </span>
              SHARPOINT
            </Link>

            {emblem && <div className="mb-4 flex justify-center">{emblem}</div>}

            <div className="space-y-1 text-center">
              <h1 className="text-[30px] font-extrabold tracking-tight text-white">{title}</h1>
              <p className="text-[13.5px] text-slate-400">{subtitle}</p>
            </div>

            <div className="mt-7">{children}</div>

            {footer && <div className="mt-5 text-center text-sm text-slate-400">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  )
}

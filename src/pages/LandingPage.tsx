
import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Bot,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardCheck,
  FolderOpen,
  GraduationCap,
  Sparkles,
  Users,
  UsersRound,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePublicStats, type PublicStats } from '@/features/stats/hooks'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { useAuth } from '@/features/auth/auth-context'
import './LandingPage.css'

/*
 * The four figures are REAL: public_platform_stats() returns five aggregate counts
 * and nothing else — no rows, no identifiers, no PII.
 *
 * A figure renders only when the call returns one. If the function is missing or
 * the request fails, the tile drops its number rather than showing a zero it
 * cannot vouch for, and the failure is logged in the browser console.
 */
function formatCount(value?: number): string | null {
  if (value === undefined) return null
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}K+`
  return String(value)
}

function buildStats(counts?: PublicStats) {
  return [
    { value: formatCount(counts?.students), label: counts?.students === 1 ? 'Learner' : 'Learners', icon: Users, color: 'blue' },
    { value: formatCount(counts?.teachers), label: counts?.teachers === 1 ? 'Educator' : 'Educators', icon: GraduationCap, color: 'cyan' },
    { value: formatCount(counts?.courses), label: counts?.courses === 1 ? 'Course' : 'Courses', icon: BookOpen, color: 'green' },
    { value: formatCount(counts?.opportunities), label: counts?.opportunities === 1 ? 'Opportunity' : 'Opportunities', icon: Sparkles, color: 'purple' },
  ]
}

/*
 * The five cards under the hero. Each links to the page that actually does the
 * job — a landing card that goes nowhere is the same dead control as a dead nav
 * link. Signed-out visitors land on sign-in, which is the correct next step.
 */
const FEATURES = [
  {
    title: 'Smart Learning',
    detail: 'Access courses, resources and track your progress.',
    cta: 'Explore',
    to: '/app/courses',
    icon: BookOpen,
    color: 'blue',
  },
  {
    title: 'Collaborative Community',
    detail: 'Connect with peers and faculty members.',
    cta: 'Join community',
    to: '/app/community',
    icon: UsersRound,
    color: 'violet',
  },
  {
    title: 'Assignments & Grading',
    detail: 'Submit assignments and view grades instantly.',
    cta: 'View details',
    to: '/app/assignments',
    icon: ClipboardCheck,
    color: 'green',
  },
  {
    title: 'Events & Calendar',
    detail: 'Never miss important events and deadlines.',
    cta: 'See calendar',
    to: '/app/events',
    icon: CalendarDays,
    color: 'amber',
  },
  {
    title: 'Cloud Resources',
    detail: 'Store and access your study materials securely.',
    cta: 'Get started',
    to: '/app/resources',
    icon: FolderOpen,
    color: 'sky',
  },
]

const featureCards = [
  { title: 'Study Groups', detail: 'Find your people', icon: Users, color: 'cyan' },
  { title: 'AI Study Assistant', detail: 'Learn smarter', icon: Bot, color: 'blue' },
  { title: 'Internships', detail: 'Explore opportunities', icon: BriefcaseBusiness, color: 'purple' },
  { title: 'Academic Resources', detail: 'Notes, PYQs & more', icon: BookOpen, color: 'green' },
]


declare global {
  interface Window {
    __AUTH_ARRIVAL__?: boolean
  }
}

export function LandingPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  /*
   * Someone who just clicked the confirmation link has a session and no idea
   * what to do next: the page offers them "Get Started" as if they were new.
   * Send them straight in.
   */
  useEffect(() => {
    if (user && !loading && window.__AUTH_ARRIVAL__) navigate('/app', { replace: true })
  }, [user, loading, navigate])

  const publicStats = usePublicStats()
  const stats = buildStats(publicStats.data)

  return (
    <main className="sp-landing">
      <header className="sp-header">
        <div className="sp-header-inner">
          <Link to="/" className="sp-brand">
            <span className="sp-brand-icon"><GraduationCap size={32} /></span>
            <span className="sp-brand-copy"><strong>SHARPOINT</strong><small>Learn · Collaborate · Grow</small></span>
          </Link>

          <nav className="sp-nav">
            {/*
              * Every link here has to lead somewhere.
              *
              * "For Learners", "For Educators", "Features" and "About" used to be
              * anchors into sections below the hero. Those sections were removed,
              * so four of the five links scrolled to nothing — a dead control is
              * worse than no control. The two role links now go to the real sign-up
              * page (where you pick your role); the two with no destination are
              * gone rather than left pointing at a void.
              */}
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <Link to="/sign-up">For Learners</Link>
            <Link to="/sign-up">For Educators</Link>
          </nav>

          <div className="sp-header-actions">
            <ThemeToggle />
            {user ? (
              <Button className="sp-header-cta" asChild>
                <Link to="/app">Go to dashboard <ArrowRight size={15} /></Link>
              </Button>
            ) : (
              <>
                <Button variant="outline" className="sp-signin-button" asChild>
                  <Link to="/sign-in">Sign In</Link>
                </Button>
                <Button className="sp-header-cta" asChild>
                  <Link to="/sign-up">Get Started <ArrowRight size={15} /></Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <section id="home" className="sp-hero">
        <div className="sp-hero-art" aria-hidden="true" />
        <div className="sp-hero-shade" aria-hidden="true" />

        <div className="sp-hero-inner">
          <div className="sp-hero-copy">
            <div className="sp-eyebrow"><Sparkles size={14} /> YOUR CAMPUS. ONE CONNECTED WORLD.</div>
            <h1>
              <span className="sp-line-one">One Campus.</span>
              <br />
              <span className="sp-line-two">
                Infinite <span className="sp-word-gradient">Possibilities.</span>
              </span>
            </h1>
            <h2>Connect Minds. Share Knowledge. Build Your Future.</h2>
            <p className="sp-hero-description">
              SHARPOINT is an all-in-one academic and collaboration platform
              where learners, educators and communities come together to learn,
              teach, collaborate and grow.
            </p>
            <div className="sp-hero-actions">
              <Button className="sp-primary-button" size="lg" asChild>
                <Link to="/sign-up">Get Started <ArrowRight size={17} /></Link>
              </Button>
              <Button className="sp-video-button" variant="outline" size="lg" asChild>
                <Link to="/sign-up">Sign up</Link>
              </Button>
            </div>

            {/*
              * Rendered only when the counts actually arrive.
              *
              * If public_platform_stats() is unavailable — an unmigrated project,
              * or a paused one — the tiles fall back to four bare labels, which
              * reads as a broken page rather than an intentional one. Omitting the
              * strip leaves the hero ending cleanly at the buttons, and the figures
              * simply appear once the database answers.
              */}
            {publicStats.data && (
              <div className="sp-stats">
                {stats.map(({ value, label, icon: Icon, color }) => (
                  <div className="sp-stat" key={label}>
                    <span className={`sp-stat-icon ${color}`}><Icon size={20} /></span>
                    <span className="sp-stat-text">
                      {value !== null && <strong>{value}</strong>}
                      <span>{label}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sp-hero-visual">
            <div className="sp-campus-caption">Learners<br />Educators<br />Together<br />Stronger</div>
            <div className="sp-laptop-caption" aria-hidden="true">Learn<br />Collaborate<br />Grow</div>
            {featureCards.map(({ title, detail, icon: Icon, color }, index) => (
              <div className={`sp-floating-card sp-floating-${index + 1}`} key={title}>
                <span className={`sp-floating-icon ${color}`}><Icon size={19} /></span>
                <span className="sp-floating-text"><strong>{title}</strong><small>{detail}</small></span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── features ─────────────────────────────────────────────────────── */}
      <section id="features" className="sp-features">
        <div className="sp-features-head">
          <span className="sp-features-rule" aria-hidden="true" />
          <h2>Explore Our Features</h2>
          <span className="sp-features-rule" aria-hidden="true" />
        </div>

        <div className="sp-features-grid">
          {FEATURES.map(({ title, detail, cta, to, icon: Icon, color }) => (
            <Link to={to} className="sp-feature-card" key={title}>
              <span className={`sp-feature-icon ${color}`}><Icon size={22} /></span>
              <h3>{title}</h3>
              <p>{detail}</p>
              <span className="sp-feature-link">{cta} <ArrowRight size={14} /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="sp-bottom-join">
        <p>Your campus is already here.</p>
        <Button className="sp-primary-button" asChild>
          <Link to={user ? '/app' : '/sign-up'}>
            {user ? 'Open dashboard' : 'Join Now'} <ArrowRight size={16} />
          </Link>
        </Button>
      </section>

      <footer className="sp-footer">
        <Link to="/" className="sp-footer-brand"><GraduationCap size={22} /> SHARPOINT</Link>
        <p>Learn · Collaborate · Grow</p>
        <div className="sp-footer-links"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></div>
        <small>© {new Date().getFullYear()} SHARPOINT. All rights reserved.</small>
      </footer>
    </main>
  )
}

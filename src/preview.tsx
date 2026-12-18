/* LOCAL QA ONLY — renders the authenticated shell for screenshots. Never shipped. */
import React from 'react'
import ReactDOM from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/styles/globals.css'
import { AuthContext, type AuthContextValue } from '@/features/auth/auth-context'
import { startOfMonth, startOfWeek, endOfMonth, endOfWeek, endOfDay } from 'date-fns'
import { ThemeProvider } from '@/app/theme'
import { AppShell } from '@/components/layout/AppShell'
import { StudentHomePage } from '@/features/dashboard/StudentHomePage'
import { TeacherHomePage } from '@/features/dashboard/TeacherHomePage'
import { AdminHomePage } from '@/features/dashboard/AdminHomePage'
import { ProfilePage } from '@/features/profiles/ProfilePage'
import { ResourcesPage } from '@/features/resources/ResourcesPage'
import { MessagesPage } from '@/features/messaging/MessagesPage'
import { OpportunitiesPage } from '@/features/opportunities/OpportunitiesPage'
import { NotificationsPage } from '@/features/notifications/NotificationsPage'
import { EventsPage } from '@/features/events/EventsPage'
import { LandingPage } from '@/pages/LandingPage'
import { AssignmentsPage } from '@/features/assignments/AssignmentsPage'
import { CoursesPage } from '@/features/courses/CoursesPage'
import { StudyGroupsPage } from '@/features/study-groups/StudyGroupsPage'
import { LeaderboardPage } from '@/features/leaderboard/LeaderboardPage'
import { StudentsPage } from '@/features/teacher/StudentsPage'
import { CoursesManagePage } from '@/features/teacher/CoursesManagePage'
import { SubmissionsPage } from '@/features/teacher/SubmissionsPage'
import { AnalyticsPage } from '@/features/teacher/AnalyticsPage'
import { RolesPage } from '@/features/admin/RolesPage'


const ok = async () => ({ error: null })
const role = new URLSearchParams(location.search).get('as') ?? 'student'
const USER_ID = 'preview-user-0001'
const auth: AuthContextValue = {
  session: null,
  user: { id: USER_ID, email: 'revanth@campus.edu' } as unknown as AuthContextValue['user'],
  loading: false,
  signIn: ok,
  signInWithProvider: ok,
  resendConfirmation: ok,
  signUp: async () => ({ error: null, needsVerification: false }),
  signOut: async () => {},
  signOutEverywhere: ok,
  requestPasswordReset: ok,
  updatePassword: ok,
}

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

// Seed the three queries the shell needs, so the sidebar renders the real
// role-based navigation and the banner shows a real name.
qc.setQueryData(['profile', USER_ID], {
  id: USER_ID,
  full_name: 'Revanth Kumar',
  email: 'revanth@campus.edu',
  avatar_url: null,
  bio: null,
  course: 'B.Tech CSE',
  year: '3rd Year',
})
qc.setQueryData(['roles', USER_ID], [role])
qc.setQueryData(['account-status', USER_ID], 'active')
qc.setQueryData(['unread-messages', USER_ID], 3)
qc.setQueryData(['public-stats'], { students: 1284, teachers: 96, courses: 42, opportunities: 31, resources: 210 })

// Seed the calendar window so the month grid can be seen without a database.
{
  const now = new Date()
  const start = startOfWeek(startOfMonth(now), { weekStartsOn: 1 })
  const end = endOfWeek(endOfMonth(now), { weekStartsOn: 1 })
  const at = (day: number, hour: number) => {
    const d = new Date(now.getFullYear(), now.getMonth(), day, hour, 0, 0)
    return d.toISOString()
  }
  qc.setQueryData(['events', start.toISOString(), endOfDay(end).toISOString()], [
    { id: 'e1', title: 'Tech Fest 2027', description: 'Annual technology festival', location: 'Main auditorium', starts_at: at(10, 10), ends_at: at(10, 17), audience: 'all', is_published: true, created_by: USER_ID, created_at: at(1, 9) },
    { id: 'e2', title: 'Project submission deadline', description: null, location: null, starts_at: at(15, 23), ends_at: null, audience: 'student', is_published: true, created_by: USER_ID, created_at: at(1, 9) },
    { id: 'e3', title: 'Workshop: React basics', description: null, location: 'Lab 2', starts_at: at(20, 15), ends_at: at(20, 17), audience: 'all', is_published: true, created_by: USER_ID, created_at: at(1, 9) },
    { id: 'e4', title: 'Placement drive', description: null, location: 'Seminar hall', starts_at: at(24, 9), ends_at: null, audience: 'all', is_published: true, created_by: USER_ID, created_at: at(1, 9) },
  ])
}


const show = (msg: string) => {
  const el = document.getElementById('root')
  if (el) el.innerHTML = '<pre style="padding:20px;font:12px monospace;color:#b00;white-space:pre-wrap">' + msg + '</pre>'
}
window.addEventListener('error', (e) => show('window.onerror: ' + (e.message || '') + '\n' + (e.error?.stack || '')))
window.addEventListener('unhandledrejection', (e) => show('unhandled rejection: ' + String((e as PromiseRejectionEvent).reason)))

try {
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={qc}>
      <ThemeProvider>
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={[new URLSearchParams(location.search).get('page') ?? (new URLSearchParams(location.search).get('as') === 'teacher' ? '/teacher' : new URLSearchParams(location.search).get('as') === 'admin' ? '/admin' : '/app')]}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route element={<AppShell />}>
              <Route path="/app" element={<StudentHomePage />} />
            <Route path="/teacher" element={<TeacherHomePage />} />
            <Route path="/admin" element={<AdminHomePage />} />
            <Route path="/app/profile" element={<ProfilePage />} />
            <Route path="/app/resources" element={<ResourcesPage />} />
            <Route path="/app/messages" element={<MessagesPage />} />
            <Route path="/app/opportunities" element={<OpportunitiesPage />} />
            <Route path="/app/notifications" element={<NotificationsPage />} />
            <Route path="/app/events" element={<EventsPage />} />
            <Route path="/app/assignments" element={<AssignmentsPage />} />
            <Route path="/app/courses" element={<CoursesPage />} />
            <Route path="/app/groups" element={<StudyGroupsPage />} />
            <Route path="/app/leaderboard" element={<LeaderboardPage />} />
            <Route path="/teacher/students" element={<StudentsPage />} />
            <Route path="/teacher/courses" element={<CoursesManagePage />} />
            <Route path="/teacher/submissions" element={<SubmissionsPage />} />
            <Route path="/teacher/analytics" element={<AnalyticsPage />} />
            <Route path="/admin/roles" element={<RolesPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  </React.StrictMode>,
)
} catch (err) {
  show('render threw: ' + (err instanceof Error ? err.stack : String(err)))
}

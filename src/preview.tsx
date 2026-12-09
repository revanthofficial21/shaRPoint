/* LOCAL QA ONLY — renders the authenticated shell for screenshots. Never shipped. */
import React from 'react'
import ReactDOM from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/styles/globals.css'
import { AuthContext, type AuthContextValue } from '@/features/auth/auth-context'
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

const ok = async () => ({ error: null })
const role = new URLSearchParams(location.search).get('as') ?? 'student'
const USER_ID = 'preview-user-0001'
const auth: AuthContextValue = {
  session: null,
  user: { id: USER_ID, email: 'revanth@campus.edu' } as unknown as AuthContextValue['user'],
  loading: false,
  signIn: ok,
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
            <Route element={<AppShell />}>
              <Route path="/app" element={<StudentHomePage />} />
            <Route path="/teacher" element={<TeacherHomePage />} />
            <Route path="/admin" element={<AdminHomePage />} />
            <Route path="/app/profile" element={<ProfilePage />} />
            <Route path="/app/resources" element={<ResourcesPage />} />
            <Route path="/app/messages" element={<MessagesPage />} />
            <Route path="/app/opportunities" element={<OpportunitiesPage />} />
            <Route path="/app/notifications" element={<NotificationsPage />} />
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

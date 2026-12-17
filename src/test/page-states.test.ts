import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Every page that reads data must be able to say the read failed.
 *
 * RolesPage rendered four role cards from a user directory with no error branch.
 * When the request failed, `(data ?? [])` produced a count of zero for every role —
 * a failure displayed as a fact, which an administrator would have believed. No
 * type check, lint rule or build step notices that; only a person reading the code.
 *
 * Pages that are pure forms have no data to fail, so they are listed explicitly
 * rather than silently skipped.
 */

const root = process.cwd()

/**
 * Pages exempt from the check, each for a stated reason — not silently skipped.
 *
 * Form-only pages submit; they do not read a list whose emptiness could be
 * mistaken for a fact. The other two handle failure through a different route:
 * the assistant only reads a profile for a greeting, and the auth callback has
 * its own timeout screen rather than a query error state.
 */
const EXEMPT = new Set([
  'src/features/auth/pages/SignInPage.tsx',
  'src/features/auth/pages/SignUpPage.tsx',
  'src/features/auth/pages/ForgotPasswordPage.tsx',
  'src/features/auth/pages/ResetPasswordPage.tsx',
  'src/features/ai/AssistantPage.tsx',
  'src/features/auth/pages/AuthCallbackPage.tsx',
])

function pages(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...pages(full))
    else if (/Page\.tsx$/.test(entry.name)) out.push(full)
  }
  return out
}

describe('page error handling', () => {
  it('every data-reading page handles the error case', () => {
    const missing: string[] = []

    for (const file of pages(path.join(root, 'src', 'features'))) {
      const rel = path.relative(root, file).split(path.sep).join('/')
      if (EXEMPT.has(rel)) continue

      const src = fs.readFileSync(file, 'utf8')
      const readsData = /\buse[A-Z]\w*\(/.test(src)
      if (!readsData) continue

      /*
       * `isError` or an ErrorState — NOT a bare `error`. Matching the word `error`
       * was satisfied by `const { data, error } = await supabase…`, a local
       * variable inside the query function, so the check passed on TeacherHomePage
       * while the page never looked at the query's failure state at all.
       */
      const handlesError = /isError|ErrorState/.test(src)
      if (!handlesError) missing.push(rel)
    }

    expect(missing).toEqual([])
  })

  it('RolesPage never renders a zero it has not measured', () => {
    const src = fs.readFileSync(path.join(root, 'src', 'features', 'admin', 'RolesPage.tsx'), 'utf8')

    // the counts grid must be gated on real data, not on a `?? []` fallback
    expect(src).toContain('directory.isError')
    expect(src).toContain('{directory.data && (')
  })

  it('StatCard never renders an unknown figure as zero', () => {
    const src = fs.readFileSync(
      path.join(root, 'src', 'components', 'common', 'StatCard.tsx'),
      'utf8',
    )

    // `value ?? 0` states "none" when the truth is "we could not count".
    expect(src).not.toContain('value ?? 0')
    expect(src).toContain("value === undefined ? '—' : value")
  })

  it('every text input has an accessible name', () => {
    // A placeholder is not a label: it disappears on input and is not reliably
    // announced, so a field whose only name is its placeholder is unlabelled.
    const unlabelled: string[] = []

    for (const file of fs.readdirSync(path.join(root, 'src', 'features'), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .flatMap((d) =>
        fs
          .readdirSync(path.join(root, 'src', 'features', d.name), { withFileTypes: true })
          .filter((e) => e.isFile() && /Page\.tsx$/.test(e.name))
          .map((e) => path.join(root, 'src', 'features', d.name, e.name)),
      )) {
      const src = fs.readFileSync(file, 'utf8')
      for (const match of src.matchAll(/<Input\b[\s\S]*?\n\s*\/>/g)) {
        const block = match[0]
        if (/aria-label|id=/.test(block)) continue
        unlabelled.push(`${path.relative(root, file)}:${src.slice(0, match.index).split('\n').length}`)
      }
    }

    expect(unlabelled).toEqual([])
  })
})

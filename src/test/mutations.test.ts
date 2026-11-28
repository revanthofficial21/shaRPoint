import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * No user action may fail in silence.
 *
 * Twelve `.mutate(...)` calls had no `onError` anywhere — not on the call, not on
 * the hook, and the QueryClient had no global mutation handler either. So posting
 * to the community, liking a post, deleting one, bookmarking a resource or leaving
 * a study group could all fail with the interface simply not changing. The user
 * clicks, nothing happens, and there is nothing to report.
 *
 * This walks each `.mutate(...)` call with balanced parentheses, because a naive
 * character window both missed real handlers and invented missing ones.
 */

const root = process.cwd()

/**
 * Deliberately silent: a failed statistic on an action that already succeeded
 * should not raise an error to the user.
 */
const ALLOWED = new Set([
  'src/features/resources/ResourcesPage.tsx', // download counter
])

function callEnd(src: string, start: number): number {
  const open = src.indexOf('(', start)
  let depth = 0
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === '(') depth += 1
    else if (src[i] === ')') {
      depth -= 1
      if (depth === 0) return i
    }
  }
  return -1
}

function files(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...files(full))
    else if (/\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name)) out.push(full)
  }
  return out
}

describe('mutation error handling', () => {
  it('every .mutate() call reports a failure', () => {
    const silent: string[] = []

    for (const file of files(path.join(root, 'src', 'features'))) {
      const rel = path.relative(root, file).split(path.sep).join('/')
      if (ALLOWED.has(rel)) continue

      const src = fs.readFileSync(file, 'utf8')
      const re = /\.mutate\(/g
      let match: RegExpExecArray | null
      while ((match = re.exec(src)) !== null) {
        const end = callEnd(src, match.index)
        if (end === -1) continue
        const call = src.slice(match.index, end + 1)
        if (!call.includes('onError')) {
          silent.push(`${rel}:${src.slice(0, match.index).split('\n').length}`)
        }
      }
    }

    expect(silent).toEqual([])
  })

  it('a failed read never renders as an empty result', () => {
    // `!x.isLoading && (x.data ?? []).length === 0` is true after an error too,
    // which showed "No submissions yet" underneath the error state.
    const offenders: string[] = []

    for (const file of files(path.join(root, 'src', 'features'))) {
      const rel = path.relative(root, file).split(path.sep).join('/')
      const src = fs.readFileSync(file, 'utf8')
      const bad = /\{!\w+\.isLoading && \(\w+\.data \?\? \[\]\)\.length === 0/.test(src)
      if (bad) offenders.push(rel)
    }

    expect(offenders).toEqual([])
  })
})

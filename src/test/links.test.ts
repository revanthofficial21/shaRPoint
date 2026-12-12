import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Guards against dead in-page links.
 *
 * The landing nav once carried five anchors — #home, #students, #teachers,
 * #features, #about — into sections below the hero. When those sections were
 * removed, four of the five links kept pointing at nothing. Nothing caught it:
 * TypeScript does not type-check string anchors, the build is happy, and the page
 * renders perfectly. A link that scrolls nowhere is simply a broken control.
 */

const root = process.cwd()

function tsxFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...tsxFiles(full))
    else if (/\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name)) out.push(full)
  }
  return out
}

describe('in-page links', () => {
  it('every href="#x" has a matching id="x" in the same file', () => {
    const broken: string[] = []

    for (const file of tsxFiles(path.join(root, 'src'))) {
      const src = fs.readFileSync(file, 'utf8')
      const anchors = [...src.matchAll(/href=["'`]#([A-Za-z][\w-]*)["'`]/g)].map((m) => m[1])
      if (anchors.length === 0) continue

      const ids = new Set([...src.matchAll(/\bid=["'`]([^"'`]+)["'`]/g)].map((m) => m[1]))
      for (const anchor of anchors) {
        if (!ids.has(anchor)) {
          broken.push(`${path.relative(root, file)}: href="#${anchor}" has no matching id`)
        }
      }
    }

    expect(broken).toEqual([])
  })

  it('the landing nav leads somewhere for every item', () => {
    const landing = fs.readFileSync(path.join(root, 'src', 'pages', 'LandingPage.tsx'), 'utf8')

    // No leftover anchors into removed sections. `#features` is no longer dead —
    // the section is back — and the generic id check above proves it resolves.
    for (const dead of ['#students', '#teachers', '#about']) {
      expect(landing).not.toContain(dead)
    }
    expect(landing).toContain('id="features"')

    // The role links resolve to a real route.
    expect(landing).toContain('to="/sign-up"')
  })
})

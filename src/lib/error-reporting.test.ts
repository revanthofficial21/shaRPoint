import { describe, expect, it } from 'vitest'
import { reportError } from '@/lib/error-reporting'

/**
 * The reporter is the last line of defence: if it throws, a crash becomes a
 * crash loop. These pin the contract — it records, it caps, and it never throws.
 *
 * Each assertion reads the LAST entry rather than `[0]`: the module keeps a
 * single buffer for the life of the process, so earlier tests' entries are still
 * there. Asserting on index 0 made these order-dependent, which is a worse test
 * than no test.
 */
describe('reportError', () => {
  it('records an Error with its message and source', () => {
    reportError(new Error('boom'), 'render')
    const kept = window.__ERRORS__ ?? []
    expect(kept.length).toBeGreaterThan(0)
    expect(kept[kept.length - 1].message).toBe('boom')
    expect(kept[kept.length - 1].source).toBe('render')
    expect(kept[kept.length - 1].build).toBeTruthy()
  })

  it('accepts a thrown non-Error without throwing itself', () => {
    expect(() => reportError('a string was thrown', 'promise')).not.toThrow()
    const kept = window.__ERRORS__ ?? []
    expect(kept[kept.length - 1].message).toBe('a string was thrown')
    expect(kept[kept.length - 1].source).toBe('promise')
  })

  it('keeps only the most recent twenty', () => {
    for (let i = 0; i < 25; i += 1) reportError(new Error(`e${i}`))
    const kept = window.__ERRORS__ ?? []
    expect(kept).toHaveLength(20)
    expect(kept[kept.length - 1].message).toBe('e24')
  })
})

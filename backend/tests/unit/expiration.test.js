import { describe, expect, it } from 'vitest'
import { AppError } from '../../src/utils/AppError.js'
import { calculateExpiresAt, isSnippetExpired } from '../../src/utils/expiration.js'

describe('expiration utilities', () => {
  const fixedNow = new Date('2026-06-01T12:00:00.000Z')

  it('calculates expected timestamps for supported expiration presets', () => {
    expect(calculateExpiresAt('10min', fixedNow).toISOString()).toBe('2026-06-01T12:10:00.000Z')
    expect(calculateExpiresAt('1hour', fixedNow).toISOString()).toBe('2026-06-01T13:00:00.000Z')
    expect(calculateExpiresAt('24hours', fixedNow).toISOString()).toBe('2026-06-02T12:00:00.000Z')
    expect(calculateExpiresAt('7days', fixedNow).toISOString()).toBe('2026-06-08T12:00:00.000Z')
    expect(calculateExpiresAt('never', fixedNow)).toBeNull()
  })

  it('throws AppError on invalid expiration keys', () => {
    expect(() => calculateExpiresAt('30sec', fixedNow)).toThrow(AppError)
  })

  it('correctly evaluates expired vs active vs permanent timestamps', () => {
    expect(isSnippetExpired(null, fixedNow)).toBe(false)
    expect(isSnippetExpired('2026-06-01T12:05:00.000Z', fixedNow)).toBe(false)
    expect(isSnippetExpired('2026-06-01T12:00:00.000Z', fixedNow)).toBe(true)
    expect(isSnippetExpired('2026-06-01T11:59:59.000Z', fixedNow)).toBe(true)
    expect(isSnippetExpired('not-a-date', fixedNow)).toBe(true)
  })
})

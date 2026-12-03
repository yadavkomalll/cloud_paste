import { describe, expect, it } from 'vitest'
import {
  generateDeletionToken,
  generateSnippetId,
  hashDeletionToken,
  hashPassword,
  verifyDeletionToken,
  verifyPassword,
} from '../../src/utils/crypto.js'

describe('crypto utilities', () => {
  it('generates unique UUID v4 identifiers', () => {
    const ids = new Set(Array.from({ length: 50 }, () => generateSnippetId()))
    expect(ids.size).toBe(50)
  })

  it('hashes and verifies deletion tokens securely', () => {
    const token = generateDeletionToken()
    expect(token).toHaveLength(64)

    const hash = hashDeletionToken(token)
    expect(hash).not.toBe(token)
    expect(verifyDeletionToken(token, hash)).toBe(true)
    expect(verifyDeletionToken(`${token.slice(0, -1)}0`, hash)).toBe(false)
    expect(verifyDeletionToken('short', hash)).toBe(false)
    expect(verifyDeletionToken('', hash)).toBe(false)
  })

  it('hashes and verifies passwords with bcrypt', async () => {
    const hash = await hashPassword('my-secret-pass')
    expect(hash).not.toBe('my-secret-pass')
    expect(await verifyPassword('my-secret-pass', hash)).toBe(true)
    expect(await verifyPassword('wrong-pass', hash)).toBe(false)
    expect(await verifyPassword('', hash)).toBe(false)
  })
})

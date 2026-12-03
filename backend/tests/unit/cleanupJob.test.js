import { describe, expect, it, vi } from 'vitest'
import { runCleanupOnce, startCleanupJob } from '../../src/jobs/cleanupJob.js'
import { createMemorySnippetRepository } from '../../src/services/memorySnippetRepository.js'
import { createSnippetService } from '../../src/services/snippetService.js'

describe('scheduled cleanup job', () => {
  it('deletes expired records while preserving active and permanent snippets', async () => {
    const repo = createMemorySnippetRepository()
    const service = createSnippetService(repo)

    await repo.insert({
      id: '11111111-1111-4111-8111-111111111111',
      title: 'Expired',
      content: 'expired',
      language: 'text',
      createdAt: new Date(Date.now() - 120_000),
      expiresAt: new Date(Date.now() - 5_000),
      passwordHash: null,
      deletionTokenHash: 'a'.repeat(64),
    })

    await repo.insert({
      id: '22222222-2222-4222-8222-222222222222',
      title: 'Active',
      content: 'active',
      language: 'text',
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      passwordHash: null,
      deletionTokenHash: 'b'.repeat(64),
    })

    await repo.insert({
      id: '33333333-3333-4333-8333-333333333333',
      title: 'Permanent',
      content: 'forever',
      language: 'text',
      createdAt: new Date(),
      expiresAt: null,
      passwordHash: null,
      deletionTokenHash: 'c'.repeat(64),
    })

    const removed = await runCleanupOnce(service)
    expect(removed).toBe(1)
    expect(await repo.findById('11111111-1111-4111-8111-111111111111')).toBeNull()
    expect(await repo.findById('22222222-2222-4222-8222-222222222222')).not.toBeNull()
    expect(await repo.findById('33333333-3333-4333-8333-333333333333')).not.toBeNull()
  })

  it('catches database errors safely without throwing', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const brokenService = {
      async purgeExpiredSnippets() {
        throw new Error('DB connection lost')
      },
    }

    const removed = await runCleanupOnce(brokenService)
    expect(removed).toBe(0)
    expect(spy).toHaveBeenCalledOnce()
    spy.mockRestore()
  })

  it('rejects invalid cron expressions', () => {
    const service = createSnippetService(createMemorySnippetRepository())
    expect(() => startCleanupJob(service, 'invalid-cron')).toThrow()
  })
})

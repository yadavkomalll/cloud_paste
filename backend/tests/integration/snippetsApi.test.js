import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { createApp } from '../../src/app.js'
import { createMemorySnippetRepository } from '../../src/services/memorySnippetRepository.js'
import { createSnippetService } from '../../src/services/snippetService.js'

function buildTestApp({
  repository = createMemorySnippetRepository(),
  checkDatabase = async () => true,
  enableRateLimiting = false,
} = {}) {
  const snippetService = createSnippetService(repository)
  return {
    ...createApp({ snippetService, checkDatabase, enableRateLimiting }),
    repository,
  }
}

describe('Cloud Paste REST API integration', () => {
  it('GET /api/health returns 200 when database is healthy and 503 when unavailable', async () => {
    const { app } = buildTestApp()
    const okRes = await request(app).get('/api/health')
    expect(okRes.status).toBe(200)
    expect(okRes.body.data.database).toBe('connected')
    expect(okRes.headers['x-content-type-options']).toBe('nosniff')

    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { app: brokenApp } = buildTestApp({
      checkDatabase: async () => {
        throw new Error('ECONNREFUSED 127.0.0.1:5432')
      },
    })
    const errRes = await request(brokenApp).get('/api/health')
    expect(errRes.status).toBe(503)
    expect(errRes.body.error.code).toBe('DATABASE_UNAVAILABLE')
    expect(JSON.stringify(errRes.body)).not.toContain('ECONNREFUSED')
    spy.mockRestore()
  })

  it('creates, retrieves, and supports permanent snippets without exposing hashes', async () => {
    const { app } = buildTestApp()

    const createRes = await request(app).post('/api/snippets').send({
      title: 'Docker Setup',
      content: 'FROM node:24-alpine',
      language: 'dockerfile',
      expiration: 'never',
    })

    expect(createRes.status).toBe(201)
    expect(createRes.body.success).toBe(true)
    const created = createRes.body.data
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(created.expiresAt).toBeNull()
    expect(created.deletionToken).toHaveLength(64)
    expect(created.deletion_token_hash).toBeUndefined()
    expect(created.password_hash).toBeUndefined()

    const getRes = await request(app).get(`/api/snippets/${created.id}`)
    expect(getRes.status).toBe(200)
    expect(getRes.body.data.content).toBe('FROM node:24-alpine')
    expect(getRes.body.data.deletionToken).toBeUndefined()
  })

  it('rejects empty content, unsupported language, invalid expiration, oversized content, and bad UUIDs', async () => {
    const { app } = buildTestApp()

    const emptyRes = await request(app).post('/api/snippets').send({ content: '   ' })
    expect(emptyRes.status).toBe(400)
    expect(emptyRes.body.error.code).toBe('VALIDATION_ERROR')

    const badLang = await request(app)
      .post('/api/snippets')
      .send({ content: 'hello', language: 'brainfuck' })
    expect(badLang.status).toBe(400)

    const badExp = await request(app)
      .post('/api/snippets')
      .send({ content: 'hello', expiration: '99years' })
    expect(badExp.status).toBe(400)

    const oversized = await request(app)
      .post('/api/snippets')
      .send({ content: 'a'.repeat(524289), language: 'text', expiration: '1hour' })
    expect(oversized.status).toBe(413)
    expect(oversized.body.error.code).toBe('PAYLOAD_TOO_LARGE')

    const badId = await request(app).get('/api/snippets/not-a-uuid')
    expect(badId.status).toBe(400)
    expect(badId.body.error.code).toBe('INVALID_SNIPPET_ID')
  })

  it('rejects expired snippets on read and unlock even before cleanup runs', async () => {
    const { app, repository } = buildTestApp()
    const expiredId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

    await repository.insert({
      id: expiredId,
      title: 'Old Note',
      content: 'sensitive expired note',
      language: 'text',
      createdAt: new Date(Date.now() - 3600_000),
      expiresAt: new Date(Date.now() - 1_000),
      passwordHash: '$2b$10$dummyhashdummyhashdummyhashdummyhashdummyhashdummy',
      deletionTokenHash: 'f'.repeat(64),
    })

    const getRes = await request(app).get(`/api/snippets/${expiredId}`)
    expect(getRes.status).toBe(410)
    expect(getRes.body.error.code).toBe('SNIPPET_EXPIRED')
    expect(JSON.stringify(getRes.body)).not.toContain('sensitive expired note')

    const unlockRes = await request(app)
      .post(`/api/snippets/${expiredId}/unlock`)
      .send({ password: 'anything' })
    expect(unlockRes.status).toBe(410)
    expect(unlockRes.body.error.code).toBe('SNIPPET_EXPIRED')
  })

  it('enforces password protection and returns safe metadata on 401', async () => {
    const { app } = buildTestApp()

    const createRes = await request(app).post('/api/snippets').send({
      title: 'Secret Keys',
      content: 'API_KEY=top-secret',
      language: 'bash',
      expiration: '1hour',
      password: 'correct-horse',
    })
    expect(createRes.status).toBe(201)
    const { id } = createRes.body.data

    const lockedRes = await request(app).get(`/api/snippets/${id}`)
    expect(lockedRes.status).toBe(401)
    expect(lockedRes.body.error.code).toBe('PASSWORD_REQUIRED')
    expect(lockedRes.body.data.title).toBe('Secret Keys')
    expect(lockedRes.body.data.content).toBeUndefined()

    const wrongRes = await request(app)
      .post(`/api/snippets/${id}/unlock`)
      .send({ password: 'wrong-password' })
    expect(wrongRes.status).toBe(401)
    expect(wrongRes.body.error.code).toBe('INVALID_PASSWORD')

    const rightRes = await request(app)
      .post(`/api/snippets/${id}/unlock`)
      .send({ password: 'correct-horse' })
    expect(rightRes.status).toBe(200)
    expect(rightRes.body.data.content).toBe('API_KEY=top-secret')
  })

  it('enforces deletion authorization and handles missing records', async () => {
    const { app } = buildTestApp()

    const createRes = await request(app).post('/api/snippets').send({
      content: 'delete me safely',
      language: 'text',
      expiration: '10min',
    })
    const { id, deletionToken } = createRes.body.data

    const noTokenRes = await request(app).delete(`/api/snippets/${id}`)
    expect(noTokenRes.status).toBe(401)

    const wrongTokenRes = await request(app)
      .delete(`/api/snippets/${id}`)
      .set('X-Deletion-Token', 'wrong-token')
    expect(wrongTokenRes.status).toBe(403)

    const validDeleteRes = await request(app)
      .delete(`/api/snippets/${id}`)
      .set('X-Deletion-Token', deletionToken)
    expect(validDeleteRes.status).toBe(200)
    expect(validDeleteRes.body.data.deleted).toBe(true)

    const missingRes = await request(app).get(`/api/snippets/${id}`)
    expect(missingRes.status).toBe(404)
    expect(missingRes.body.error.code).toBe('SNIPPET_NOT_FOUND')
  })

  it('masks internal database errors without leaking stack traces or SQL details', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const brokenRepo = {
      async findById() {
        throw new Error('FATAL: password authentication failed for user postgres')
      },
    }
    const { app } = buildTestApp({ repository: brokenRepo })

    const res = await request(app).get('/api/snippets/11111111-1111-4111-8111-111111111111')
    expect(res.status).toBe(500)
    expect(res.body.error.code).toBe('INTERNAL_ERROR')
    expect(JSON.stringify(res.body)).not.toContain('postgres')
    expect(JSON.stringify(res.body)).not.toContain('FATAL')
    spy.mockRestore()
  })

  it('enforces rate limiting on password unlock attempts', async () => {
    const { app } = buildTestApp({ enableRateLimiting: true })
    const createRes = await request(app).post('/api/snippets').send({
      content: 'rate limited secret',
      language: 'text',
      expiration: '1hour',
      password: 'secret-pass',
    })
    const { id } = createRes.body.data

    for (let i = 0; i < 15; i += 1) {
      const attempt = await request(app)
        .post(`/api/snippets/${id}/unlock`)
        .send({ password: 'wrong' })
      expect(attempt.status).toBe(401)
    }

    const blocked = await request(app)
      .post(`/api/snippets/${id}/unlock`)
      .send({ password: 'wrong' })
    expect(blocked.status).toBe(429)
    expect(blocked.body.error.code).toBe('RATE_LIMIT_EXCEEDED')
  })
})

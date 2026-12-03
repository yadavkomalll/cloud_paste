import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../../src/app.js'
import { createAuthService } from '../../src/services/authService.js'
import { createMemorySnippetRepository } from '../../src/services/memorySnippetRepository.js'
import { createMemoryUserRepository } from '../../src/services/memoryUserRepository.js'
import { createSnippetService } from '../../src/services/snippetService.js'

function buildTestApp() {
  const snippetRepo = createMemorySnippetRepository()
  const userRepo = createMemoryUserRepository()
  const snippetService = createSnippetService(snippetRepo)
  const authService = createAuthService(userRepo)
  return {
    ...createApp({ snippetService, authService, enableRateLimiting: false }),
    snippetRepo,
  }
}

describe('Auth & Saved Snippets API', () => {
  it('registers a user, logs in, and returns profile on /api/auth/me', async () => {
    const { app } = buildTestApp()

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Dev',
      email: 'Alice@Example.com',
      password: 'password123',
    })
    expect(regRes.status).toBe(201)
    expect(regRes.body.data.user.email).toBe('alice@example.com')
    expect(regRes.body.data.user.password_hash).toBeUndefined()
    expect(regRes.body.data.token).toBeTruthy()

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@example.com',
      password: 'password123',
    })
    expect(dupRes.status).toBe(409)
    expect(dupRes.body.error.code).toBe('EMAIL_IN_USE')

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'wrong-password',
    })
    expect(badLogin.status).toBe(401)

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'password123',
    })
    expect(loginRes.status).toBe(200)
    const token = loginRes.body.data.token

    const unauthMe = await request(app).get('/api/auth/me')
    expect(unauthMe.status).toBe(401)

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
    expect(meRes.status).toBe(200)
    expect(meRes.body.data.user.email).toBe('alice@example.com')
  })

  it('syncs owned and bookmarked snippets for signed-in users and supports owner deletion', async () => {
    const { app, snippetRepo } = buildTestApp()

    const aliceReg = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    })
    const aliceToken = aliceReg.body.data.token

    const bobReg = await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'password123',
    })
    const bobToken = bobReg.body.data.token

    // Alice creates a snippet while authenticated
    const aliceCreate = await request(app)
      .post('/api/snippets')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        title: 'Alice Config',
        content: 'port: 8080',
        language: 'yaml',
        expiration: '24hours',
      })
    expect(aliceCreate.status).toBe(201)
    expect(aliceCreate.body.data.isOwner).toBe(true)
    const aliceSnippetId = aliceCreate.body.data.id

    // Anonymous snippet created by someone else
    const anonCreate = await request(app).post('/api/snippets').send({
      title: 'Public Bash',
      content: 'echo hello',
      language: 'bash',
      expiration: '1hour',
    })
    const anonSnippetId = anonCreate.body.data.id

    // Alice bookmarks the anonymous snippet
    const saveRes = await request(app)
      .post(`/api/snippets/${anonSnippetId}/save`)
      .set('Authorization', `Bearer ${aliceToken}`)
    expect(saveRes.status).toBe(200)

    // Expired snippet owned by Alice should not appear in /mine
    await snippetRepo.insert({
      id: '99999999-9999-4999-8999-999999999999',
      userId: aliceReg.body.data.user.id,
      title: 'Expired Mine',
      content: 'old',
      language: 'text',
      createdAt: new Date(Date.now() - 60_000),
      expiresAt: new Date(Date.now() - 1_000),
      passwordHash: null,
      deletionTokenHash: 'a'.repeat(64),
    })

    const mineRes = await request(app)
      .get('/api/snippets/mine')
      .set('Authorization', `Bearer ${aliceToken}`)
    expect(mineRes.status).toBe(200)
    expect(mineRes.body.data.snippets).toHaveLength(2)

    // Bob cannot delete Alice's snippet without deletion token
    const bobDeleteFail = await request(app)
      .delete(`/api/snippets/${aliceSnippetId}`)
      .set('Authorization', `Bearer ${bobToken}`)
    expect(bobDeleteFail.status).toBe(401)

    // Alice (owner) can delete her snippet using only her JWT
    const aliceDeleteOk = await request(app)
      .delete(`/api/snippets/${aliceSnippetId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
    expect(aliceDeleteOk.status).toBe(200)

    // Unsave removes bookmark
    const unsaveRes = await request(app)
      .delete(`/api/snippets/${anonSnippetId}/save`)
      .set('Authorization', `Bearer ${aliceToken}`)
    expect(unsaveRes.status).toBe(200)

    const mineAfter = await request(app)
      .get('/api/snippets/mine')
      .set('Authorization', `Bearer ${aliceToken}`)
    expect(mineAfter.body.data.snippets).toHaveLength(0)
  })
})

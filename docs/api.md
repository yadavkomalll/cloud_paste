# Cloud Paste REST API Reference

Base URL (local development): `http://localhost:5000/api`

All responses use a consistent JSON envelope:

- **Success:** `{ "success": true, "data": { ... } }`
- **Error:** `{ "success": false, "error": { "code": "ERROR_CODE", "message": "..." } }`

---

## Canonical Field Values

- **`language`:** `text` (default), `javascript`, `python`, `java`, `c`, `cpp`, `html`, `css`, `json`, `yaml`, `bash`, `sql`, `dockerfile`, `hcl`
- **`expiration`:** `10min`, `1hour`, `24hours` (default), `7days`, `never`
- **Limits:** `title` max `150` characters; `content` max `524288` UTF-8 bytes (`512 KB`); optional `password` `4–128` characters.

---

## Endpoints

### 1. Health Check
`GET /api/health`

Checks Express availability and PostgreSQL connectivity (`SELECT 1`).

- **200 OK**
  ```json
  {
    "success": true,
    "data": {
      "status": "ok",
      "service": "cloud-paste-api",
      "database": "connected",
      "timestamp": "2026-12-03T19:51:53.000Z"
    }
  }
  ```
- **503 Service Unavailable** (`DATABASE_UNAVAILABLE`)

---

### 2. Create Snippet
`POST /api/snippets` *(Rate limit: 30 requests / 15 min per IP)*

- **Request Body**
  ```json
  {
    "title": "Kubernetes Commands",
    "content": "kubectl get pods",
    "language": "bash",
    "expiration": "1hour",
    "password": "optional-password"
  }
  ```
- **201 Created**
  ```json
  {
    "success": true,
    "data": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Kubernetes Commands",
      "language": "bash",
      "createdAt": "2026-12-03T19:51:53.000Z",
      "expiresAt": "2026-12-03T20:51:53.000Z",
      "isProtected": true,
      "sharePath": "/p/550e8400-e29b-41d4-a716-446655440000",
      "deletionToken": "9f86d081884c7d659a2feaa0c55ad015..."
    }
  }
  ```
  > `deletionToken` is returned **once** upon creation and is never retrievable again.
- **Errors:** `400 VALIDATION_ERROR`, `400 INVALID_JSON`, `413 PAYLOAD_TOO_LARGE`, `429 RATE_LIMIT_EXCEEDED`, `500 INTERNAL_ERROR`.

---

### 3. Get Snippet
`GET /api/snippets/:id`

- **200 OK** (Public, unexpired snippet)
  ```json
  {
    "success": true,
    "data": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "Kubernetes Commands",
      "content": "kubectl get pods",
      "language": "bash",
      "createdAt": "2026-12-03T19:51:53.000Z",
      "expiresAt": "2026-12-03T20:51:53.000Z",
      "isProtected": false
    }
  }
  ```
- **401 Unauthorized** (`PASSWORD_REQUIRED`): Password-protected snippet; returns safe metadata in `data` without `content`.
- **400 Bad Request** (`INVALID_SNIPPET_ID`): `:id` is not a valid UUID.
- **404 Not Found** (`SNIPPET_NOT_FOUND`): Snippet does not exist, was deleted, or was cleaned up.
- **410 Gone** (`SNIPPET_EXPIRED`): Snippet has passed `expires_at`.

---

### 4. Unlock Password-Protected Snippet
`POST /api/snippets/:id/unlock` *(Rate limit: 15 attempts / 15 min per IP)*

- **Request Body:** `{ "password": "your-password" }`
- **200 OK:** Same response structure as `GET /api/snippets/:id` with `content` included.
- **Errors:** `400 INVALID_SNIPPET_ID`, `400 VALIDATION_ERROR`, `401 INVALID_PASSWORD`, `404 SNIPPET_NOT_FOUND`, `410 SNIPPET_EXPIRED`, `429 RATE_LIMIT_EXCEEDED`.

---

### 5. Delete Snippet
`DELETE /api/snippets/:id`

- **Required Header:** `X-Deletion-Token: <deletionToken>`
- **200 OK**
  ```json
  {
    "success": true,
    "data": {
      "deleted": true,
      "id": "550e8400-e29b-41d4-a716-446655440000"
    }
  }
  ```
- **Errors:** `400 INVALID_SNIPPET_ID`, `401 DELETION_UNAUTHORIZED` (missing token), `403 DELETION_UNAUTHORIZED` (invalid token), `404 SNIPPET_NOT_FOUND`.

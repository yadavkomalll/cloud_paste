# Cloud Paste Architecture

Cloud Paste uses a **three-tier architecture** separating presentation, business logic/security, and relational persistence.

## 1. Three-Tier Breakdown

```mermaid
flowchart TD
    subgraph T1["Tier 1: Presentation (React + Vite + Tailwind)"]
        LP[LandingPage]
        CP[CreateSnippetPage + CodeMirror 6]
        VP[ViewSnippetPage + Prism.js Viewer]
        API_CLIENT[Axios Client: services/api.js]
    end

    subgraph T2["Tier 2: Application (Node.js + Express 5)"]
        MW[Helmet + CORS + Rate Limiters + JSON 600KB Cap]
        VAL[Zod Validation Middleware]
        CTRL[Controllers: health / snippet]
        SVC[snippetService: Business Rules & Expiration]
        REPO[pgSnippetRepository: Parameterized SQL]
        JOB[node-cron: cleanupJob]
    end

    subgraph T3["Tier 3: Data (PostgreSQL)"]
        POOL[pg.Pool]
        TBL[(snippets table + partial expires_at index)]
    end

    CP --> API_CLIENT
    VP --> API_CLIENT
    API_CLIENT --> MW --> VAL --> CTRL --> SVC --> REPO --> POOL --> TBL
    JOB --> SVC
```

---

## 2. Core Workflows

### Create Snippet & Deletion Token Issuance
```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend (/new)
    participant API as Express API
    participant DB as PostgreSQL

    User->>FE: Enter code, language, expiration, optional password
    FE->>API: POST /api/snippets
    API->>API: Zod validate + generate UUID + 256-bit deletionToken
    API->>API: Compute UTC expires_at, SHA-256(token), bcrypt(password)
    API->>DB: INSERT INTO snippets (...)
    DB-->>API: Saved row
    API-->>FE: 201 Created { id, sharePath, expiresAt, deletionToken }
    FE->>FE: Store deletionToken in localStorage + display shareable URL
```

### Read, Expiration Gate & Password Unlock
```mermaid
sequenceDiagram
    actor Viewer
    participant FE as Frontend (/p/:id)
    participant API as Express API
    participant DB as PostgreSQL

    Viewer->>FE: Open /p/:id
    FE->>API: GET /api/snippets/:id
    API->>DB: SELECT ... FROM snippets WHERE id = $1
    alt Row missing
        API-->>FE: 404 SNIPPET_NOT_FOUND
    else expires_at <= NOW()
        API-->>FE: 410 SNIPPET_EXPIRED
    else password_hash is set
        API-->>FE: 401 PASSWORD_REQUIRED { metadata only }
        Viewer->>FE: Submit password
        FE->>API: POST /api/snippets/:id/unlock { password }
        API->>API: bcrypt.compare(password, password_hash)
        API-->>FE: 200 OK { snippet + content }
    else Public & active
        API-->>FE: 200 OK { snippet + content }
    end
```

---

## 3. Database Design Rationale

Table: `snippets` (defined in [database/schema.sql](../database/schema.sql) and [database/migrations/001_create_snippets_table.sql](../database/migrations/001_create_snippets_table.sql))

- **`id UUID PRIMARY KEY`**: 122 bits of randomness from `crypto.randomUUID()` prevents sequential ID enumeration.
- **`TIMESTAMPTZ`**: Stores `created_at` and `expires_at` in UTC; `expires_at` is `NULL` for permanent snippets.
- **Database `CHECK` constraints**: Enforce non-empty content, `octet_length(content) <= 524288`, valid language enum values, and `expires_at > created_at` at the storage layer.
- **Partial Index (`idx_snippets_expires_at`)**: Indexes `snippets (expires_at) WHERE expires_at IS NOT NULL`, excluding permanent snippets so periodic `node-cron` cleanup scans stay small and fast.

---

## 4. Security Controls

- **XSS Prevention:** `CodeViewer` tokenizes snippets via `Prism.tokenize` and renders pure React `<span>` nodes without `dangerouslySetInnerHTML`.
- **SQL Injection Prevention:** All queries in `pgSnippetRepository.js` use `$1, $2, ...` parameter binding.
- **Secret Handling:** Passwords use `bcrypt` (cost 10); deletion tokens use 256-bit random values stored as SHA-256 hashes and verified with `crypto.timingSafeEqual`. Plaintext secrets and hashes are never returned on read endpoints.
- **Abuse & Error Control:** `helmet`, strict `CORS_ORIGIN`, tiered `express-rate-limit` policies, `600kb` Express body cap, and centralized `errorHandler` that hides internal database errors and stack traces.

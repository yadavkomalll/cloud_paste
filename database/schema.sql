-- Cloud Paste Reference Schema (PostgreSQL)

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS snippets (
    id UUID PRIMARY KEY,
    user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(150) NULL,
    content TEXT NOT NULL,
    language VARCHAR(50) NOT NULL DEFAULT 'text',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NULL,
    password_hash TEXT NULL,
    deletion_token_hash TEXT NOT NULL,

    CONSTRAINT chk_snippets_content_not_empty
        CHECK (length(trim(content)) > 0),
    CONSTRAINT chk_snippets_content_size
        CHECK (octet_length(content) <= 524288),
    CONSTRAINT chk_snippets_language_valid
        CHECK (language IN (
            'text', 'javascript', 'python', 'java', 'c', 'cpp',
            'html', 'css', 'json', 'yaml', 'bash', 'sql',
            'dockerfile', 'hcl'
        )),
    CONSTRAINT chk_snippets_expires_after_created
        CHECK (expires_at IS NULL OR expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS idx_snippets_expires_at
    ON snippets (expires_at)
    WHERE expires_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_snippets_user_id
    ON snippets (user_id)
    WHERE user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS saved_snippets (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    snippet_id UUID NOT NULL REFERENCES snippets(id) ON DELETE CASCADE,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, snippet_id)
);

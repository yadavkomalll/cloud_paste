const STORAGE_KEY = 'cloud_paste_deletion_tokens'

function readTokenMap() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function writeTokenMap(map) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function saveDeletionToken(snippetId, token) {
  if (!snippetId || !token) return
  const map = readTokenMap()
  map[snippetId] = token
  writeTokenMap(map)
}

export function getStoredDeletionToken(snippetId) {
  if (!snippetId) return null
  const map = readTokenMap()
  return map[snippetId] ?? null
}

export function removeStoredDeletionToken(snippetId) {
  if (!snippetId) return
  const map = readTokenMap()
  if (snippetId in map) {
    delete map[snippetId]
    writeTokenMap(map)
  }
}

const STORAGE_KEY = 'cloud_paste_saved_pastes'
const MAX_LOCAL_PASTES = 50

function readLocalList() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalList(list) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(list.slice(0, MAX_LOCAL_PASTES)),
    )
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function getLocalSavedPastes() {
  return readLocalList().filter(
    (item) => !item.expiresAt || new Date(item.expiresAt).getTime() > Date.now(),
  )
}

export function isPasteSavedLocally(id) {
  if (!id) return false
  return getLocalSavedPastes().some((item) => item.id === id)
}

export function savePasteLocally(snippet) {
  if (!snippet?.id) return
  const current = getLocalSavedPastes().filter((item) => item.id !== snippet.id)
  const entry = {
    id: snippet.id,
    title: snippet.title || null,
    language: snippet.language || 'text',
    createdAt: snippet.createdAt || new Date().toISOString(),
    expiresAt: snippet.expiresAt ?? null,
    isProtected: Boolean(snippet.isProtected),
    savedAt: new Date().toISOString(),
  }
  writeLocalList([entry, ...current])
}

export function removeLocalSavedPaste(id) {
  if (!id) return
  const next = readLocalList().filter((item) => item.id !== id)
  writeLocalList(next)
}

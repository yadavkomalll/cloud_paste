import {
  AlertCircle,
  Bookmark,
  Calendar,
  Check,
  Clock,
  Code2,
  Copy,
  Download,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  RefreshCw,
  Trash2,
  WrapText,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import CodeViewer from '../components/CodeViewer'
import { useAuth } from '../hooks/useAuth'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'
import { useToast } from '../hooks/useToast'
import {
  deleteSnippet,
  getSnippet,
  normalizeApiError,
  saveSnippetToAccount,
  unlockSnippet,
  unsaveSnippetFromAccount,
} from '../services/api'
import { buildDownloadFilename, getLanguageLabel } from '../utils/constants'
import {
  getStoredDeletionToken,
  removeStoredDeletionToken,
} from '../utils/deletionTokens'
import { formatDateTime, formatExpirationStatus } from '../utils/formatters'
import {
  isPasteSavedLocally,
  removeLocalSavedPaste,
  savePasteLocally,
} from '../utils/savedPastes'
import { ExpiredState } from './ExpiredPage'
import { NotFoundState } from './NotFoundPage'

function ViewSnippetContent({ id }) {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { showToast } = useToast()
  const { copiedKey, copy } = useCopyToClipboard()

  const [status, setStatus] = useState('loading') // loading | ready | locked | expired | not_found | error
  const [snippet, setSnippet] = useState(null)
  const [lockedMeta, setLockedMeta] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  const [passwordInput, setPasswordInput] = useState('')
  const [unlockError, setUnlockError] = useState('')
  const [unlocking, setUnlocking] = useState(false)

  const [wrapLines, setWrapLines] = useState(false)
  const [savedLocally, setSavedLocally] = useState(() => isPasteSavedLocally(id))
  const [savingBookmark, setSavingBookmark] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [tokenInput, setTokenInput] = useState(() => getStoredDeletionToken(id) || '')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true

    getSnippet(id)
      .then((data) => {
        if (!active) return
        setSnippet(data)
        setStatus('ready')
      })
      .catch((err) => {
        if (!active) return
        const normalized = normalizeApiError(err)
        if (normalized.status === 401 && normalized.code === 'PASSWORD_REQUIRED') {
          setLockedMeta(normalized.data)
          setStatus('locked')
          return
        }
        if (normalized.status === 410 || normalized.code === 'SNIPPET_EXPIRED') {
          setErrorMessage(normalized.message)
          setStatus('expired')
          return
        }
        if (
          normalized.status === 404 ||
          normalized.status === 400 ||
          normalized.code === 'SNIPPET_NOT_FOUND' ||
          normalized.code === 'INVALID_SNIPPET_ID'
        ) {
          setStatus('not_found')
          return
        }

        setErrorMessage(normalized.message)
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [id, reloadCount])

  function handleRetry() {
    setStatus('loading')
    setErrorMessage('')
    setUnlockError('')
    setReloadCount((c) => c + 1)
  }

  async function handleUnlock(event) {
    event.preventDefault()
    if (!passwordInput) {
      setUnlockError('Please enter the snippet password.')
      return
    }

    setUnlocking(true)
    setUnlockError('')

    try {
      const data = await unlockSnippet(id, passwordInput)
      setSnippet(data)
      setPasswordInput('')
      setStatus('ready')
      showToast('Snippet unlocked', 'success')
    } catch (err) {
      const normalized = normalizeApiError(err)
      if (normalized.status === 410) {
        setErrorMessage(normalized.message)
        setStatus('expired')
        return
      }
      setUnlockError(normalized.message)
    } finally {
      setUnlocking(false)
    }
  }

  function handleDownload() {
    if (!snippet) return
    const filename = buildDownloadFilename(snippet.title, snippet.language, snippet.id)
    const blob = new Blob([snippet.content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
    showToast(`Downloaded ${filename}`, 'success')
  }

  async function handleToggleSave() {
    if (!snippet) return

    if (isAuthenticated) {
      setSavingBookmark(true)
      try {
        if (snippet.isSaved) {
          await unsaveSnippetFromAccount(snippet.id)
          setSnippet((prev) => ({ ...prev, isSaved: false }))
          showToast('Removed from your saved snippets.', 'info')
        } else {
          await saveSnippetToAccount(snippet.id)
          setSnippet((prev) => ({ ...prev, isSaved: true }))
          showToast('Saved to your account!', 'success')
        }
      } catch (err) {
        showToast(normalizeApiError(err).message, 'error')
      } finally {
        setSavingBookmark(false)
      }
      return
    }

    if (savedLocally) {
      removeLocalSavedPaste(snippet.id)
      setSavedLocally(false)
      showToast('Removed from Saved Pastes.', 'info')
    } else {
      savePasteLocally(snippet)
      setSavedLocally(true)
      showToast('Saved to this browser!', 'success')
    }
  }

  async function handleDelete(event) {
    event.preventDefault()
    const token = tokenInput.trim()
    if (!snippet?.isOwner && !token) {
      showToast('Please provide the deletion token for this snippet.', 'error')
      return
    }

    setDeleting(true)
    try {
      await deleteSnippet(id, snippet?.isOwner ? null : token)
      removeStoredDeletionToken(id)
      removeLocalSavedPaste(id)
      showToast('Snippet deleted permanently.', 'success')
      navigate('/saved')
    } catch (err) {
      const normalized = normalizeApiError(err)
      showToast(normalized.message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  if (status === 'loading') {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 py-24 text-slate-500 dark:text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400" />
        <p className="mt-3 text-sm font-medium">Loading snippet...</p>
      </div>
    )
  }

  if (status === 'expired') {
    return <ExpiredState message={errorMessage} />
  }

  if (status === 'not_found') {
    return <NotFoundState />
  }

  if (status === 'error') {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h1 className="mt-6 text-xl font-bold text-slate-900 dark:text-white">
          Unable to load snippet
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{errorMessage}</p>
        <button
          type="button"
          onClick={handleRetry}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          <RefreshCw className="h-4 w-4" />
          Try Again
        </button>
      </div>
    )
  }

  if (status === 'locked') {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            {lockedMeta?.title || 'Password Protected Snippet'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Enter the password provided by the creator to view this{' '}
            <span className="font-medium">{getLanguageLabel(lockedMeta?.language)}</span> snippet.
          </p>

          <form onSubmit={handleUnlock} className="mt-5 space-y-4">
            {unlockError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-200"
              >
                {unlockError}
              </div>
            )}
            <div>
              <label
                htmlFor="unlock-password"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Password
              </label>
              <input
                id="unlock-password"
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter snippet password"
                autoFocus
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={unlocking}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-60"
            >
              {unlocking ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  Unlock Snippet
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    )
  }

  const shareUrl = `${window.location.origin}/p/${snippet.id}`
  const isSaved = isAuthenticated ? snippet.isSaved : savedLocally

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-5 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              {snippet.title || 'Untitled Snippet'}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Code2 className="h-3.5 w-3.5" />
              {getLanguageLabel(snippet.language)}
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Created {formatDateTime(snippet.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {formatExpirationStatus(snippet.expiresAt)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setWrapLines((w) => !w)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              wrapLines
                ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/50 dark:bg-indigo-500/15 dark:text-indigo-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <WrapText className="h-3.5 w-3.5" />
            Wrap
          </button>

          <button
            type="button"
            onClick={handleToggleSave}
            disabled={savingBookmark}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              isSaved
                ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
            {isSaved ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </button>

          <button
            type="button"
            onClick={() => copy(shareUrl, 'Shareable link copied!', 'link')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {copiedKey === 'link' ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Link2 className="h-3.5 w-3.5" />
            )}
            Copy Link
          </button>

          <button
            type="button"
            onClick={() => copy(snippet.content, 'Snippet content copied!', 'content')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500"
          >
            {copiedKey === 'content' ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            Copy Content
          </button>

          <button
            type="button"
            onClick={() => setDeleteOpen((open) => !open)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      {deleteOpen && (
        <form
          onSubmit={handleDelete}
          className="mb-5 rounded-2xl border border-rose-200 bg-rose-50/60 p-4 dark:border-rose-900/60 dark:bg-rose-950/30"
        >
          <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
            Delete this snippet permanently
          </p>
          <p className="mt-0.5 text-xs text-rose-800/90 dark:text-rose-300/80">
            {snippet.isOwner
              ? 'You own this snippet via your signed-in account. Confirm below to delete it permanently.'
              : 'Deletion requires the secret deletion token issued when this snippet was created.'}
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            {!snippet.isOwner && (
              <input
                type="text"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Paste deletion token..."
                className="flex-1 rounded-xl border border-rose-200 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 focus:border-rose-500 focus:outline-none dark:border-rose-800/70 dark:bg-slate-950 dark:text-white"
              />
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
              >
                {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      <CodeViewer code={snippet.content} language={snippet.language} wrapLines={wrapLines} />
    </div>
  )
}

export default function ViewSnippetPage() {
  const { id } = useParams()
  return <ViewSnippetContent key={id} id={id} />
}

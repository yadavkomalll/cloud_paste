import {
  Bookmark,
  Clock,
  Cloud,
  Code2,
  ExternalLink,
  HardDrive,
  Loader2,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import {
  deleteSnippet,
  getMySnippets,
  normalizeApiError,
  unsaveSnippetFromAccount,
} from '../services/api'
import { getLanguageLabel } from '../utils/constants'
import { removeStoredDeletionToken } from '../utils/deletionTokens'
import { formatDateTime, formatExpirationStatus } from '../utils/formatters'
import {
  getLocalSavedPastes,
  removeLocalSavedPaste,
} from '../utils/savedPastes'

function SavedSnippetCard({ item, onRemove, onDelete, isAccountItem }) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/p/${item.id}`}
            className="truncate text-base font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
          >
            {item.title || 'Untitled Snippet'}
          </Link>
          <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Code2 className="h-3 w-3" />
            {getLanguageLabel(item.language)}
          </span>
          {item.isProtected && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
              <Lock className="h-3 w-3" />
              Protected
            </span>
          )}
          {isAccountItem && item.isOwner && (
            <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              Owner
            </span>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span>Created {formatDateTime(item.createdAt)}</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatExpirationStatus(item.expiresAt)}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Link
          to={`/p/${item.id}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open
        </Link>

        {isAccountItem && item.isOwner ? (
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onRemove(item.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Remove
          </button>
        )}
      </div>
    </div>
  )
}

export default function SavedPastesPage() {
  const { isAuthenticated, authLoading, user } = useAuth()
  const { showToast } = useToast()

  const [localPastes, setLocalPastes] = useState(() => getLocalSavedPastes())
  const [accountPastes, setAccountPastes] = useState([])
  const [loadingAccount, setLoadingAccount] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) return

    let active = true
    Promise.resolve().then(() => {
      if (active) setLoadingAccount(true)
    })

    getMySnippets()
      .then((snippets) => {
        if (active) setAccountPastes(snippets)
      })
      .catch((err) => {
        if (!active) return
        showToast(normalizeApiError(err).message, 'error')
      })
      .finally(() => {
        if (active) setLoadingAccount(false)
      })

    return () => {
      active = false
    }
  }, [isAuthenticated, showToast])

  function handleRemoveLocal(id) {
    removeLocalSavedPaste(id)
    setLocalPastes(getLocalSavedPastes())
    showToast('Removed from browser saved list.', 'info')
  }

  async function handleUnbookmarkAccount(id) {
    try {
      await unsaveSnippetFromAccount(id)
      setAccountPastes((prev) => prev.filter((item) => item.id !== id))
      showToast('Removed from your saved snippets.', 'info')
    } catch (err) {
      showToast(normalizeApiError(err).message, 'error')
    }
  }

  async function handleDeleteOwned(id) {
    try {
      await deleteSnippet(id, null)
      removeStoredDeletionToken(id)
      removeLocalSavedPaste(id)
      setAccountPastes((prev) => prev.filter((item) => item.id !== id))
      setLocalPastes(getLocalSavedPastes())
      showToast('Snippet deleted permanently.', 'success')
    } catch (err) {
      showToast(normalizeApiError(err).message, 'error')
    }
  }

  const accountIds = new Set(accountPastes.map((item) => item.id))
  const browserOnlyPastes = isAuthenticated
    ? localPastes.filter((item) => !accountIds.has(item.id))
    : localPastes

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Saved Pastes
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isAuthenticated
              ? `Synced snippets & bookmarks for ${user.name} (${user.email}).`
              : 'Snippets saved in this browser. Sign in to sync across devices.'}
          </p>
        </div>

        <Link
          to="/new"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Create New Paste
        </Link>
      </div>

      {/* Account sync callout when logged out */}
      {!authLoading && !isAuthenticated && (
        <div className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 dark:border-indigo-500/30 dark:bg-indigo-500/10 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Want your saved snippets on every device?
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Create a free account or sign in to sync your pastes and bookmarks in Supabase.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/login"
              className="rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-500/40 dark:bg-slate-900 dark:text-indigo-300"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Create Account
            </Link>
          </div>
        </div>
      )}

      {/* Account synced snippets */}
      {isAuthenticated && (
        <section className="mb-10">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            <Cloud className="h-4 w-4 text-indigo-500" />
            Synced Account Pastes
          </div>

          {loadingAccount ? (
            <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-900/50">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
            </div>
          ) : accountPastes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-800">
              <Bookmark className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                No synced snippets yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Create a paste while signed in or click &ldquo;Save&rdquo; on any snippet you view.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {accountPastes.map((item) => (
                <SavedSnippetCard
                  key={item.id}
                  item={item}
                  isAccountItem
                  onRemove={handleUnbookmarkAccount}
                  onDelete={handleDeleteOwned}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Browser-local saved snippets */}
      <section>
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
          <HardDrive className="h-4 w-4 text-slate-400" />
          {isAuthenticated ? 'Saved Locally in This Browser' : 'Browser Saved Pastes'}
        </div>

        {browserOnlyPastes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-800">
            <Bookmark className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              No saved snippets in this browser
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Pastes you create or bookmark will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {browserOnlyPastes.map((item) => (
              <SavedSnippetCard
                key={item.id}
                item={item}
                isAccountItem={false}
                onRemove={handleRemoveLocal}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

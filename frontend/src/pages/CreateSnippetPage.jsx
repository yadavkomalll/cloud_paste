import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Plus,
  Send,
  ShieldAlert,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import CodeEditor from '../components/CodeEditor'
import { useToast } from '../hooks/useToast'
import { useCopyToClipboard } from '../hooks/useCopyToClipboard'
import { createSnippet, normalizeApiError } from '../services/api'
import {
  EXPIRATIONS,
  LANGUAGES,
  MAX_CONTENT_BYTES,
  MAX_TITLE_LENGTH,
} from '../utils/constants'
import { saveDeletionToken } from '../utils/deletionTokens'
import { formatBytes, formatDateTime, getUtf8ByteLength } from '../utils/formatters'
import { savePasteLocally } from '../utils/savedPastes'

export default function CreateSnippetPage() {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [language, setLanguage] = useState('javascript')
  const [expiration, setExpiration] = useState('24hours')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [createdResult, setCreatedResult] = useState(null)

  const { showToast } = useToast()
  const { copiedKey, copy } = useCopyToClipboard()

  const contentBytes = useMemo(() => getUtf8ByteLength(content), [content])
  const isOverLimit = contentBytes > MAX_CONTENT_BYTES

  function validateForm() {
    if (!content.trim()) {
      return 'Please paste some code or text before creating a snippet.'
    }
    if (isOverLimit) {
      return `Snippet exceeds the ${formatBytes(MAX_CONTENT_BYTES)} maximum size limit.`
    }
    if (title.trim().length > MAX_TITLE_LENGTH) {
      return `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`
    }
    if (password && password.length < 4) {
      return 'Optional password must be at least 4 characters long.'
    }
    return ''
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const validationError = validateForm()
    if (validationError) {
      setErrorMessage(validationError)
      showToast(validationError, 'error')
      return
    }

    setErrorMessage('')
    setSubmitting(true)

    try {
      const payload = {
        title: title.trim() || undefined,
        content,
        language,
        expiration,
        password: password || undefined,
      }
      const data = await createSnippet(payload)
      saveDeletionToken(data.id, data.deletionToken)
      savePasteLocally(data)
      setCreatedResult(data)
      showToast('Snippet created successfully!', 'success')
    } catch (err) {
      const normalized = normalizeApiError(err)
      setErrorMessage(normalized.message)
      showToast(normalized.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  function handleReset() {
    setTitle('')
    setContent('')
    setPassword('')
    setErrorMessage('')
    setCreatedResult(null)
  }

  if (createdResult) {
    const shareUrl = `${window.location.origin}/p/${createdResult.id}`
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm dark:border-emerald-800/60 dark:bg-slate-900 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Check className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Snippet Ready to Share
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Your paste has been saved securely and its unique URL is live.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Shareable URL
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  aria-label="Shareable URL"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => copy(shareUrl, 'Shareable link copied!', 'share-url')}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
                >
                  {copiedKey === 'share-url' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copiedKey === 'share-url' ? 'Copied' : 'Copy Link'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-indigo-500" />
                Expires: <strong>{formatDateTime(createdResult.expiresAt)}</strong>
              </span>
              {createdResult.isProtected && (
                <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <KeyRound className="h-4 w-4" />
                  Password protected
                </span>
              )}
            </div>

            {createdResult.deletionToken && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-800/60 dark:bg-amber-950/30">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                      Save your one-time deletion token
                    </p>
                    <p className="mt-0.5 text-xs text-amber-800/90 dark:text-amber-300/80">
                      We stored a copy in this browser, but if you switch devices you will need
                      this token to delete the snippet early. It will not be shown again.
                    </p>
                    <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                      <code className="flex-1 overflow-x-auto rounded-lg border border-amber-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-800 dark:border-amber-800/60 dark:bg-slate-950 dark:text-slate-200">
                        {createdResult.deletionToken}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          copy(
                            createdResult.deletionToken,
                            'Deletion token copied!',
                            'del-token',
                          )
                        }
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100/70 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200"
                      >
                        {copiedKey === 'del-token' ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Copy Token
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
            <Link
              to={`/p/${createdResult.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              <ExternalLink className="h-4 w-4" />
              View Snippet
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Create Another Paste
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          Create New Paste
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Paste code, commands, or notes and configure syntax highlighting and expiration.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Metadata bar */}
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="snippet-title"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Title (optional)
            </label>
            <input
              id="snippet-title"
              type="text"
              maxLength={MAX_TITLE_LENGTH}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Production Nginx Config"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500"
            />
          </div>

          <div>
            <label
              htmlFor="snippet-language"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Language
            </label>
            <select
              id="snippet-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="snippet-expiration"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Expiration
            </label>
            <select
              id="snippet-expiration"
              value={expiration}
              onChange={(e) => setExpiration(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              {EXPIRATIONS.map((exp) => (
                <option key={exp.value} value={exp.value}>
                  {exp.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Editor */}
        <div>
          <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium">Content</span>
            <span className={isOverLimit ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}>
              {formatBytes(contentBytes)} / {formatBytes(MAX_CONTENT_BYTES)}
            </span>
          </div>
          <CodeEditor value={content} onChange={setContent} language={language} />
        </div>

        {/* Bottom bar: optional password + submit */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70 sm:flex-row sm:items-end">
          <div className="w-full sm:max-w-xs">
            <label
              htmlFor="snippet-password"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              <KeyRound className="h-3.5 w-3.5 text-indigo-500" />
              Password protection (optional)
            </label>
            <div className="relative mt-1.5">
              <input
                id="snippet-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave blank for public link"
                autoComplete="new-password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-10 pl-3.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || isOverLimit}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating Paste...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Create Paste
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

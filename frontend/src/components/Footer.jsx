import { Cloud, Lock, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white/60 dark:border-slate-800/80 dark:bg-slate-950/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-sm text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-indigo-500" />
          <span className="font-medium text-slate-700 dark:text-slate-200">Cloud Paste</span>
          <span className="text-slate-400 dark:text-slate-600">•</span>
          <span>Secure cloud code &amp; note sharing</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Read-only safe rendering
          </span>
          <span className="inline-flex items-center gap-1">
            <Lock className="h-3.5 w-3.5 text-indigo-500" />
            Server-enforced expiration
          </span>
          <Link
            to="/new"
            className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            New Paste
          </Link>
        </div>
      </div>
    </footer>
  )
}

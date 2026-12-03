import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useToast } from '../hooks/useToast'

const TYPE_STYLES = {
  success: {
    wrapper:
      'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/80 dark:bg-emerald-950/90 dark:text-emerald-100',
    Icon: CheckCircle2,
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  error: {
    wrapper:
      'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800/80 dark:bg-rose-950/90 dark:text-rose-100',
    Icon: AlertCircle,
    iconColor: 'text-rose-600 dark:text-rose-400',
  },
  info: {
    wrapper:
      'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
    Icon: Info,
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
}

export default function ToastContainer() {
  const { toasts, dismissToast } = useToast()

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const config = TYPE_STYLES[toast.type] || TYPE_STYLES.info
        const { Icon } = config
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg backdrop-blur-md transition-all ${config.wrapper}`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${config.iconColor}`} />
            <span className="flex-1 font-medium">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 opacity-70 transition-opacity hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

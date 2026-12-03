import { useCallback, useState } from 'react'
import { ToastContext } from './toastContextObject'

let nextToastId = 1

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback(
    (message, type = 'info', durationMs = 3500) => {
      const id = nextToastId++
      setToasts((prev) => [...prev, { id, message, type }])
      if (durationMs > 0) {
        window.setTimeout(() => dismissToast(id), durationMs)
      }
      return id
    },
    [dismissToast],
  )

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>
      {children}
    </ToastContext.Provider>
  )
}

import { useCallback, useState } from 'react'
import { useToast } from './useToast'

export function useCopyToClipboard() {
  const [copiedKey, setCopiedKey] = useState(null)
  const { showToast } = useToast()

  const copy = useCallback(
    async (text, label = 'Copied to clipboard', key = 'default') => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text)
        } else {
          const textarea = document.createElement('textarea')
          textarea.value = text
          textarea.setAttribute('readonly', '')
          textarea.style.position = 'fixed'
          textarea.style.opacity = '0'
          document.body.appendChild(textarea)
          textarea.select()
          document.execCommand('copy')
          document.body.removeChild(textarea)
        }

        setCopiedKey(key)
        showToast(label, 'success')
        window.setTimeout(() => {
          setCopiedKey((current) => (current === key ? null : current))
        }, 2000)
        return true
      } catch {
        showToast('Failed to copy to clipboard', 'error')
        return false
      }
    },
    [showToast],
  )

  return { copiedKey, copy }
}

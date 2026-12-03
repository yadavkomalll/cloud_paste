const textEncoder = new TextEncoder()

export function getUtf8ByteLength(text) {
  return textEncoder.encode(text || '').length
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function formatDateTime(isoString) {
  if (!isoString) return 'Never'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return 'Unknown'

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function formatExpirationStatus(expiresAt) {
  if (!expiresAt) return 'Never expires'

  const target = new Date(expiresAt).getTime()
  const diffMs = target - Date.now()

  if (Number.isNaN(target)) return 'Unknown'
  if (diffMs <= 0) return 'Expired'

  const totalMinutes = Math.floor(diffMs / 60000)
  if (totalMinutes < 1) return 'Expires in < 1 min'
  if (totalMinutes < 60) return `Expires in ${totalMinutes} min`

  const totalHours = Math.floor(totalMinutes / 60)
  if (totalHours < 24) return `Expires in ${totalHours} hr${totalHours === 1 ? '' : 's'}`

  const totalDays = Math.floor(totalHours / 24)
  return `Expires in ${totalDays} day${totalDays === 1 ? '' : 's'}`
}

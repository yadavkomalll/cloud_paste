export const MAX_CONTENT_BYTES = 524288 // 512 KB
export const MAX_TITLE_LENGTH = 150

export const LANGUAGES = [
  { value: 'text', label: 'Plain Text', prism: 'plain', ext: 'txt' },
  { value: 'javascript', label: 'JavaScript', prism: 'javascript', ext: 'js' },
  { value: 'python', label: 'Python', prism: 'python', ext: 'py' },
  { value: 'java', label: 'Java', prism: 'java', ext: 'java' },
  { value: 'c', label: 'C', prism: 'c', ext: 'c' },
  { value: 'cpp', label: 'C++', prism: 'cpp', ext: 'cpp' },
  { value: 'html', label: 'HTML', prism: 'markup', ext: 'html' },
  { value: 'css', label: 'CSS', prism: 'css', ext: 'css' },
  { value: 'json', label: 'JSON', prism: 'json', ext: 'json' },
  { value: 'yaml', label: 'YAML', prism: 'yaml', ext: 'yaml' },
  { value: 'bash', label: 'Bash / Shell', prism: 'bash', ext: 'sh' },
  { value: 'sql', label: 'SQL', prism: 'sql', ext: 'sql' },
  { value: 'dockerfile', label: 'Dockerfile', prism: 'docker', ext: 'Dockerfile' },
  { value: 'hcl', label: 'Terraform / HCL', prism: 'hcl', ext: 'tf' },
]

export const EXPIRATIONS = [
  { value: '10min', label: '10 minutes' },
  { value: '1hour', label: '1 hour' },
  { value: '24hours', label: '24 hours' },
  { value: '7days', label: '7 days' },
  { value: 'never', label: 'Never (Permanent)' },
]

export function getLanguageLabel(value) {
  return LANGUAGES.find((lang) => lang.value === value)?.label ?? 'Plain Text'
}

export function getPrismLanguage(value) {
  return LANGUAGES.find((lang) => lang.value === value)?.prism ?? 'plain'
}

export function buildDownloadFilename(title, language, id) {
  const ext = LANGUAGES.find((lang) => lang.value === language)?.ext ?? 'txt'
  if (ext === 'Dockerfile' && !title) {
    return 'Dockerfile'
  }
  const safeBase = (title || `snippet-${String(id || '').slice(0, 8) || 'paste'}`)
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'snippet'
  return ext === 'Dockerfile' ? `${safeBase}.Dockerfile` : `${safeBase}.${ext}`
}

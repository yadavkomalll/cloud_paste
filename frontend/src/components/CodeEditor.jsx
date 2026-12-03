import { cpp } from '@codemirror/lang-cpp'
import { css } from '@codemirror/lang-css'
import { html } from '@codemirror/lang-html'
import { java } from '@codemirror/lang-java'
import { javascript } from '@codemirror/lang-javascript'
import { json } from '@codemirror/lang-json'
import { python } from '@codemirror/lang-python'
import { sql } from '@codemirror/lang-sql'
import { yaml } from '@codemirror/lang-yaml'
import { StreamLanguage } from '@codemirror/language'
import { dockerFile } from '@codemirror/legacy-modes/mode/dockerfile'
import { shell } from '@codemirror/legacy-modes/mode/shell'
import { oneDark } from '@codemirror/theme-one-dark'
import CodeMirror from '@uiw/react-codemirror'
import { useMemo } from 'react'
import { useTheme } from '../hooks/useTheme'

const LANGUAGE_EXTENSIONS = {
  javascript: () => javascript({ jsx: true }),
  python: () => python(),
  java: () => java(),
  c: () => cpp(),
  cpp: () => cpp(),
  html: () => html(),
  css: () => css(),
  json: () => json(),
  yaml: () => yaml(),
  bash: () => StreamLanguage.define(shell),
  sql: () => sql(),
  dockerfile: () => StreamLanguage.define(dockerFile),
  hcl: () => [],
  text: () => [],
}

export default function CodeEditor({
  value,
  onChange,
  language = 'text',
  placeholder = 'Paste your code, terminal commands, configuration, or notes here...',
  minHeight = '360px',
}) {
  const { isDark } = useTheme()

  const extensions = useMemo(() => {
    const factory = LANGUAGE_EXTENSIONS[language]
    if (!factory) return []
    const ext = factory()
    return Array.isArray(ext) ? ext : [ext]
  }, [language])

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-colors focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-900">
      <CodeMirror
        value={value}
        onChange={onChange}
        height="auto"
        minHeight={minHeight}
        maxHeight="65vh"
        theme={isDark ? oneDark : 'light'}
        extensions={extensions}
        placeholder={placeholder}
        basicSetup={{
          lineNumbers: true,
          highlightActiveLineGutter: true,
          highlightActiveLine: true,
          foldGutter: true,
          autocompletion: false,
          indentOnInput: true,
        }}
      />
    </div>
  )
}

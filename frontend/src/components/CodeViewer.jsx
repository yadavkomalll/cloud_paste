import Prism from 'prismjs'
import 'prismjs/components/prism-clike'
import 'prismjs/components/prism-bash'
import 'prismjs/components/prism-c'
import 'prismjs/components/prism-cpp'
import 'prismjs/components/prism-css'
import 'prismjs/components/prism-docker'
import 'prismjs/components/prism-hcl'
import 'prismjs/components/prism-java'
import 'prismjs/components/prism-javascript'
import 'prismjs/components/prism-json'
import 'prismjs/components/prism-markup'
import 'prismjs/components/prism-python'
import 'prismjs/components/prism-sql'
import 'prismjs/components/prism-yaml'
import { useMemo } from 'react'
import { getPrismLanguage } from '../utils/constants'

/**
 * Flatten Prism tokens into per-line arrays of { text, types } segments
 * so we can render with pure React nodes (no dangerouslySetInnerHTML).
 */
function tokenizeToLines(code, prismLanguage) {
  const grammar = Prism.languages[prismLanguage]
  if (!grammar) {
    return code.split('\n').map((line) => [{ text: line, types: [] }])
  }

  const tokens = Prism.tokenize(code, grammar)
  const lines = [[]]

  function pushText(text, types) {
    const parts = text.split('\n')
    for (let i = 0; i < parts.length; i++) {
      if (i > 0) {
        lines.push([])
      }
      if (parts[i].length > 0) {
        lines[lines.length - 1].push({ text: parts[i], types })
      }
    }
  }

  function walk(node, inheritedTypes) {
    if (typeof node === 'string') {
      pushText(node, inheritedTypes)
      return
    }
    if (Array.isArray(node)) {
      for (const child of node) {
        walk(child, inheritedTypes)
      }
      return
    }
    const nextTypes = [...inheritedTypes, node.type]
    if (node.alias) {
      if (Array.isArray(node.alias)) {
        nextTypes.push(...node.alias)
      } else {
        nextTypes.push(node.alias)
      }
    }
    walk(node.content, nextTypes)
  }

  walk(tokens, [])
  return lines
}

export default function CodeViewer({ code = '', language = 'text', wrapLines = false }) {
  const prismLanguage = getPrismLanguage(language)

  const lines = useMemo(
    () => tokenizeToLines(code, prismLanguage),
    [code, prismLanguage],
  )

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white font-mono text-sm leading-6 dark:border-slate-800 dark:bg-slate-900">
      <table className="w-full border-collapse">
        <tbody>
          {lines.map((segments, idx) => (
            <tr
              key={idx}
              className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
            >
              <td
                aria-hidden="true"
                className="w-12 select-none border-r border-slate-100 px-3 py-0.5 text-right text-xs text-slate-400 dark:border-slate-800/80 dark:text-slate-600"
              >
                {idx + 1}
              </td>
              <td
                className={`px-4 py-0.5 text-slate-800 dark:text-slate-200 ${
                  wrapLines ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
                }`}
              >
                {segments.length === 0 ? (
                  '\u200B'
                ) : (
                  segments.map((seg, segIdx) =>
                    seg.types.length > 0 ? (
                      <span
                        key={segIdx}
                        className={`prism-token ${seg.types.join(' ')}`}
                      >
                        {seg.text}
                      </span>
                    ) : (
                      <span key={segIdx}>{seg.text}</span>
                    ),
                  )
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

import { Check, Code2, Copy } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import Markdown from 'react-markdown'
import breaks from 'remark-breaks'
import gfm from 'remark-gfm'
import hljs from 'highlight.js/lib/core'
import java from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import sql from 'highlight.js/lib/languages/sql'
import python from 'highlight.js/lib/languages/python'
import bash from 'highlight.js/lib/languages/bash'
import json from 'highlight.js/lib/languages/json'
import css from 'highlight.js/lib/languages/css'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'
import type { Member } from './api'

for (const [name, grammar] of Object.entries({ java, javascript, typescript, sql, python, bash, json, css, xml, yaml })) {
  hljs.registerLanguage(name, grammar)
}

export function Avatar({ member, size = '' }: { member: Member; size?: string }) {
  const color = ['green', 'amber', 'lilac', 'blue'].includes(member.color) ? member.color : 'green'
  return <span className={`avatar ${color} ${size}`} aria-hidden="true">{Array.from(member.name)[0]}</span>
}

const formatter = new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
export function dateLabel(iso: string) {
  const date = new Date(iso)
  const minutes = Math.floor((Date.now() - date.valueOf()) / 60000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} 小时前`
  return formatter.format(date)
}

export async function copyText(text: string) {
  await navigator.clipboard.writeText(text)
}

export function CodeBlock({ code, language, preview }: { code: string; language: string; preview: boolean }) {
  const [state, setState] = useState<'idle' | 'copied' | 'error'>('idle')
  const [expanded, setExpanded] = useState(false)
  const lines = code.split('\n')
  const canExpand = preview && lines.length > 5
  const visibleCode = canExpand && !expanded ? lines.slice(0, 5).join('\n') : code
  const highlighted = hljs.getLanguage(language) ? hljs.highlight(visibleCode, { language }).value : null

  async function copy() {
    try {
      await copyText(code)
      setState('copied')
    } catch {
      setState('error')
    }
  }

  return <figure className="code">
    <figcaption>
      <span><Code2 size={16} /> {language || '纯文本'}</span>
      <button className="code-copy" onClick={copy} aria-label="复制代码">
        {state === 'copied' ? <Check size={15} /> : <Copy size={15} />}
        <span aria-live="polite">{state === 'copied' ? '已复制' : state === 'error' ? '复制失败' : '复制代码'}</span>
      </button>
    </figcaption>
    <pre tabIndex={0} aria-label="代码片段"><code>{highlighted
      ? <span dangerouslySetInnerHTML={{ __html: highlighted }} />
      : visibleCode}</code></pre>
    {canExpand && <button type="button" className="code-expand" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
      {expanded ? '收起代码' : `展开代码（${lines.length} 行）`}
    </button>}
  </figure>
}

export function Body({ text, preview }: { text: string; preview: boolean }) {
  return <div className="markdown">
    <Markdown skipHtml remarkPlugins={[gfm, breaks]} components={{
      pre({ children }: { children?: ReactNode }) {
        return <>{children}</>
      },
      code({ className, children, node }) {
        const language = className?.match(/language-([\w+-]+)/)?.[1] ?? ''
        const code = String(children ?? '')
        if (language || code.endsWith('\n') || node?.position?.start.line !== node?.position?.end.line) {
          return <CodeBlock code={code.replace(/\n$/, '')} language={language} preview={preview} />
        }
        return <code>{children}</code>
      },
      img() { return null },
      a({ href, children }) {
        return <a href={href} target="_blank" rel="noreferrer">{children}</a>
      },
    }}>{text}</Markdown>
  </div>
}

export function previewText(text: string) {
  const visible: string[] = []
  let characters = 0
  let proseLines = 0
  let fence = ''
  for (const line of text.split('\n')) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/)
    if (fence) {
      visible.push(line)
      if (marker && marker[1].startsWith(fence) && !marker[2].trim()) fence = ''
      continue
    }
    if (proseLines >= 7 || characters >= 380) return visible.join('\n').trimEnd()
    if (marker) fence = marker[1]
    const points = Array.from(line)
    if (!fence && characters + points.length > 380) {
      visible.push(points.slice(0, 380 - characters).join(''))
      return visible.join('\n').trimEnd()
    }
    visible.push(line)
    characters += Math.min(points.length, 380) + 1
    proseLines += 1
  }
  return text
}

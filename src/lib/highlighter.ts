import { createHighlighter, type BundledLanguage } from 'shiki'
import { Marked } from 'marked'
import { items } from './registry'

const highlighter = await createHighlighter({
  themes: ['github-light'],
  langs: ['typescript', 'tsx', 'javascript', 'jsx', 'bash', 'json'],
})

// Map the grammar's token colours to the same CSS palette as the live view.
const colors: Record<string, string> = {
  '#D73A49': 'key',
  '#005CC5': 'key',
  '#6F42C1': 'type',
  '#032F62': 'string',
  '#6A737D': 'comment',
}

export function highlight(text: string, lang = 'ts') {
  const { tokens } = highlighter.codeToTokens(text.trimEnd(), {
    lang: highlighter.getLoadedLanguages().includes(lang)
      ? (lang as BundledLanguage)
      : 'text',
    theme: 'github-light',
  })
  return tokens.map((line) =>
    line
      .map(({ content, color }) => {
        const value = content
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;')
        const style = colors[color ?? '']
        return style ? `<span class="${style}">${value}</span>` : value
      })
      .join(''),
  )
}

const markdown = new Marked({
  renderer: {
    html: () => '',
    image: () => '',
    table({ header, rows }) {
      const heads = header.map((cell) => this.tablecell(cell)).join('')
      const body = rows
        .map((row) => {
          const cells = row
            .map((cell, i) => {
              const label = header[i].text
                .replaceAll('&', '&amp;')
                .replaceAll('"', '&quot;')
                .replaceAll('<', '&lt;')
              return (
                '<td data-label="' +
                label +
                '"><div>' +
                this.parser.parseInline(cell.tokens) +
                '</div></td>'
              )
            })
            .join('')
          return '<tr>' + cells + '</tr>'
        })
        .join('')
      return (
        '<table><thead><tr>' +
        heads +
        '</tr></thead><tbody>' +
        body +
        '</tbody></table>'
      )
    },
    code: ({ text, lang }) =>
      `<pre><code>${highlight(text, lang ?? 'text').join('\n')}</code></pre>`,
  },
  walkTokens(token) {
    if (token.type === 'link') {
      const related = items.find(
        ({ doc }) =>
          token.href.endsWith('/' + doc.path) ||
          token.href.endsWith('/' + doc.path.replace(/\.md$/, '')),
      )
      if (related) token.href = import.meta.env.BASE_URL + related.name + '/'
      else if (!/^https?:\/\//i.test(token.href)) token.href = ''
    }
  },
})

export function documentation(text: string) {
  const sections = text.split(/(?=^## )/m).slice(1)
  const api = sections.findIndex((s) => /^## (?:API\b|`)/.test(s))
  return markdown.parse(
    sections
      .slice(Math.max(0, api))
      .join('')
      .replace(/^## API(?: Reference)?\s*/, '')
      .replace(/^(#{2,5}) /gm, '#$1 '),
    { async: false },
  )
}

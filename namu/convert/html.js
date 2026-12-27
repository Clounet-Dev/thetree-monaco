const richSource = /docs-internal-guid|google-sheets-html-origin|urn:schemas-microsoft-com:office|mso-|LibreOffice|OpenOffice|HwpAutomation|hwp/i
const ignoredTags = ['style', 'script', 'title', 'head', 'meta', 'link', 'xml', 'template', 'noscript', 'colgroup']
const blockTags = ['p', 'div', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'pre', 'blockquote', 'section', 'article', 'header', 'footer', 'main', 'aside', 'dl', 'dt', 'dd', 'figure', 'figcaption']
const blockSelector = blockTags.join(',')
const LINE = '\u0002'
const PARAGRAPH = '\u0003'
const EMPTY = '\u0004'

function cssColor(value) {
  const text = String(value || '').trim().toLowerCase()
  if(!text || ['inherit', 'initial', 'unset', 'revert', 'currentcolor', 'transparent', 'auto', 'window', 'windowtext'].includes(text)) return null
  const rgb = text.match(/^rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+%?))?/)
  if(rgb) {
    if(rgb[4] !== undefined && parseFloat(rgb[4]) === 0) return null
    return '#' + rgb.slice(1, 4).map(item => Number(item).toString(16).padStart(2, '0')).join('')
  }
  if(/^#(?:[\da-f]{3}|[\da-f]{6})$/.test(text)) return text
  if(/^[a-z]+$/.test(text)) return text
  return null
}

function isBlack(value) {
  return ['#000000', '#000', 'black'].includes(value)
}

function isWhite(value) {
  return ['#ffffff', '#fff', 'white'].includes(value)
}

function sizeLevel(value) {
  const size = parseFloat(value)
  const steps = value.endsWith('pt')
    ? [[36, 5], [24, 4], [18, 3], [14, 2], [12, 1]]
    : value.endsWith('px')
      ? [[48, 5], [32, 4], [24, 3], [18, 2], [16, 1]]
      : null
  if(!steps) return 0
  if(size <= (value.endsWith('pt') ? 8 : 11)) return -1
  return steps.find(item => size >= item[0])?.[1] || 0
}

function isBlock(node) {
  return node?.nodeType === Node.ELEMENT_NODE && blockTags.includes(node.localName)
}

function wrap(text, open, close) {
  return text.replace(/[^\n\u0002-\u0004]+/g, line => {
    const content = line.trim()
    if(!content) return line
    const start = line.indexOf(content)
    return line.slice(0, start) + open + content + close + line.slice(start + content.length)
  })
}

function finish(text) {
  return text
    .replace(/[\u0002\u0003]+/g, match => match.includes(PARAGRAPH) ? '\n\n' : '\n')
    .replaceAll(EMPTY, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+|\s+$/g, '')
}

export function convertHtml(html, { origin = '', wikiPath = '/w/' } = {}) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const rich = richSource.test(html)
  let formatted = false

  const mark = (text, open, close) => {
    const result = wrap(text, open, close)
    if(result !== text) formatted = true
    return result
  }

  const children = (node, context) => {
    let result = ''
    for(const child of node.childNodes) result += convert(child, context)
    return result
  }

  const convertText = (node, context) => {
    const text = node.textContent.replace(/\u00A0/g, ' ').replace(/[\u0002-\u0004]/g, '')
    if(context.pre) return text.replace(/\r\n?/g, '\n')
    if(!text.trim() && /[\r\n]/.test(text) && (!node.previousSibling || !node.nextSibling || isBlock(node.previousSibling) || isBlock(node.nextSibling))) return ''
    return text.replace(/[ \t\r\n]+/g, ' ')
  }

  const convertInline = (node, context) => {
    const tag = node.localName
    const style = node.style || {}
    const next = { ...context }
    const marks = []
    const plainRoot = node.id?.startsWith('docs-internal-guid') || isBlock(node.querySelector(blockSelector))
    if(/^pre/.test(style.whiteSpace)) next.pre = true

    if(!plainRoot) {
      const weight = style.fontWeight
      const bold = weight ? weight === 'bold' || weight === 'bolder' || Number(weight) >= 600 : tag === 'b' || tag === 'strong'
      const italic = style.fontStyle ? style.fontStyle === 'italic' || style.fontStyle === 'oblique' : tag === 'i' || tag === 'em'
      const decoration = `${style.textDecoration || ''} ${style.textDecorationLine || ''}`.trim()
      const underline = decoration ? decoration.includes('underline') : tag === 'u' || tag === 'ins'
      const strike = decoration ? decoration.includes('line-through') : ['s', 'strike', 'del'].includes(tag)
      const position = style.verticalAlign || (tag === 'sup' ? 'super' : tag === 'sub' ? 'sub' : '')

      if(bold && !context.bold && !context.heading) {
        next.bold = true
        marks.push(["'''", "'''"])
      }
      if(italic && !context.italic) {
        next.italic = true
        marks.push(["''", "''"])
      }
      if(underline && !context.underline && !context.link && tag !== 'a') {
        next.underline = true
        marks.push(['__', '__'])
      }
      if(strike && !context.strike) {
        next.strike = true
        marks.push(['~~', '~~'])
      }
      if((position === 'super' || position === 'sub') && !context.position) {
        next.position = true
        marks.push(position === 'super' ? ['^^', '^^'] : [',,', ',,'])
      }

      if(rich && !context.link && tag !== 'a') {
        const color = cssColor(style.color || (tag === 'font' && node.getAttribute('color')))
        const background = cssColor(style.backgroundColor || style.background)
        const level = context.heading || !style.fontSize ? 0 : sizeLevel(style.fontSize)
        if(color && !isBlack(color) && color !== context.color) {
          next.color = color
          marks.push([`{{{${color.startsWith('#') ? color : `#${color}`} `, '}}}'])
        }
        if(level && level !== context.level) {
          next.level = level
          marks.push([`{{{${level > 0 ? '+' : ''}${level} `, '}}}'])
        }
        if(background && !isWhite(background) && background !== context.background && !context.heading) {
          next.background = background
          marks.push([`{{{#!wiki style="display: inline; background-color: ${background}"\n`, '}}}'])
        }
      }
    }

    if(tag === 'a') next.link = true
    let text = children(node, next)
    for(const [open, close] of marks) text = mark(text, open, close)
    return text
  }

  const convertLink = (node, context) => {
    const text = convertInline(node, context)
    const label = text.replace(/[\n\u0002-\u0004]+/g, ' ').trim()
    const href = node.getAttribute('href')
    if(!href || !label || context.link || isBlock(node.querySelector(blockSelector))) return text
    let url
    try {
      url = new URL(href)
      if(/(?:^|\.)google\.[a-z.]+$/.test(url.hostname) && url.pathname === '/url') url = new URL(url.searchParams.get('q') || url.searchParams.get('url'))
    } catch {
      return text
    }
    if(!/^https?:$/.test(url.protocol)) return text
    formatted = true
    let target = url.href
    if(url.origin === origin && url.pathname.startsWith(wikiPath) && !url.search) {
      try {
        target = decodeURIComponent(url.pathname.slice(wikiPath.length)).replace(/([#|\]\\])/g, '\\$1') + decodeURIComponent(url.hash)
      } catch {}
    }
    const same = label === target || label === node.getAttribute('href')
    const lead = text.match(/^ /)?.[0] || ''
    const trail = text.match(/ $/)?.[0] || ''
    return `${lead}[[${target}${same ? '' : `|${label}`}]]${trail}`
  }

  const listMarker = node => {
    if(node.localName === 'ul') return '*'
    const type = node.getAttribute('type') || node.style.listStyleType || node.querySelector(':scope > li')?.style.listStyleType || ''
    return {
      a: 'a.',
      A: 'A.',
      i: 'i.',
      I: 'I.',
      'lower-alpha': 'a.',
      'lower-latin': 'a.',
      'upper-alpha': 'A.',
      'upper-latin': 'A.',
      'lower-roman': 'i.',
      'upper-roman': 'I.'
    }[type] || '1.'
  }

  const itemText = text => finish(text).replace(/\n+/g, '[br]').trim()

  const convertList = (node, context, depth) => {
    const lines = []
    const marker = listMarker(node)
    for(const child of node.children) {
      if(child.localName === 'ul' || child.localName === 'ol') {
        lines.push(...convertList(child, context, depth + 1))
        continue
      }
      if(child.localName !== 'li') continue
      const nested = []
      let text = ''
      for(const item of child.childNodes) {
        if(item.localName === 'ul' || item.localName === 'ol') nested.push(...convertList(item, context, depth + 1))
        else text += convert(item, context)
      }
      const content = itemText(text)
      if(content || !nested.length) lines.push(`${' '.repeat(depth)}${marker} ${content}`)
      lines.push(...nested)
    }
    if(lines.length) formatted = true
    return lines
  }

  const convertOfficeList = (node, context) => {
    const level = Number(node.getAttribute('style').match(/mso-list:[^;]*level(\d+)/)[1])
    const clone = node.cloneNode(true)
    let bullet = ''
    for(const item of clone.querySelectorAll('[style*="mso-list:Ignore" i]')) {
      bullet ||= item.textContent.trim()
      item.remove()
    }
    formatted = true
    const marker = /^\(?\d+[.)]/.test(bullet) ? '1.' : /^[a-z][.)]/.test(bullet) ? 'a.' : /^[A-Z][.)]/.test(bullet) ? 'A.' : '*'
    return `${LINE}${' '.repeat(level)}${marker} ${itemText(convertInline(clone, context))}${LINE}`
  }

  const convertTable = (node, context) => {
    const rows = [...node.rows].filter(row => row.style.display !== 'none')
    const cells = rows.flatMap(row => [...row.cells])
    if(!cells.length) return ''
    if(cells.length === 1) return `${LINE}${children(cells[0], context)}${LINE}`
    formatted = true
    const lines = rows.map(row => {
      let line = '||'
      for(const cell of row.cells) {
        const colspan = Number(cell.getAttribute('colspan')) || 1
        const rowspan = Number(cell.getAttribute('rowspan')) || 1
        const background = cssColor(cell.style.backgroundColor || cell.style.background || cell.getAttribute('bgcolor'))
        const align = (cell.style.textAlign || cell.getAttribute('align') || '').toLowerCase()
        const width = String(cell.getAttribute('width') || cell.style.width || '').trim()
        let options = ''
        if(colspan > 1) options += `<-${colspan}>`
        if(rowspan > 1) options += `<|${rowspan}>`
        if(rich && background && !isWhite(background)) options += `<bgcolor=${background}>`
        if(align === 'center') options += '<:>'
        if(align === 'right') options += '<)>'
        if(/^\d+(?:\.\d+)?(?:px|%|pt)?$/.test(width) && parseFloat(width)) options += `<width=${/\d$/.test(width) ? `${width}px` : width}>`
        let text = finish(convertInline(cell, { ...context, pre: false, bold: false }))
        if(cell.localName === 'th' && text && !text.includes("'''")) text = wrap(text, "'''", "'''")
        text = /^(?: +(?:\*|[1aAiI]\.) |\|\|)/m.test(text)
          ? `{{{#!wiki\n${text}\n}}}`
          : text.replace(/\n+/g, '[br]').trim()
        line += `${options} ${text}${text ? ' ' : ''}||`
      }
      return line
    }).filter(line => line !== '||')
    return `${LINE}${lines.join('\n')}${LINE}`
  }

  const convertBlock = (node, context, gap) => {
    let content = convertInline(node, context)
    const lineBreaks = /\n/.test(content)
    if(!content.replace(/[\n\u0002-\u0004]/g, '').trim()) {
      if(!lineBreaks && node.localName !== 'p') return ''
      return `${LINE}${EMPTY}${LINE}`
    }
    content = content.replace(/\n$/, '')
    if(!isBlock(node.querySelector(blockSelector))) content = content.trim()
    const align = node.style.textAlign || node.getAttribute('align')
    if(['center', 'right', 'justify'].includes(align) && (rich || align !== 'justify')) {
      formatted = true
      content = `{{{#!wiki style="text-align: ${align}"\n${finish(content)}\n}}}`
    }
    return `${gap}${content}${gap}`
  }

  const convert = (node, context) => {
    if(node.nodeType === Node.TEXT_NODE) return convertText(node, context)
    if(node.nodeType !== Node.ELEMENT_NODE) return ''
    const tag = node.localName
    if(ignoredTags.includes(tag) || node.style?.display === 'none') return ''
    if(tag === 'br') return '\n'
    if(tag === 'hr') {
      formatted = true
      return `${LINE}----${LINE}`
    }
    if(tag === 'a') return convertLink(node, context)
    if(tag === 'img') {
      const alt = (node.getAttribute('alt') || '').trim()
      const src = node.getAttribute('src') || ''
      if(context.link || !/^https?:/i.test(src)) return alt
      formatted = true
      return `[[${src}${alt ? `|${alt}` : ''}]]`
    }
    if(tag === 'ul' || tag === 'ol') return `${LINE}${convertList(node, context, 1).join('\n')}${LINE}`
    if(tag === 'table') return convertTable(node, context)
    if(/^h[1-6]$/.test(tag)) {
      const text = finish(convertInline(node, { ...context, heading: true })).replace(/\n+/g, ' ').trim()
      if(!text) return ''
      formatted = true
      const line = '='.repeat(Number(tag[1]))
      return `${LINE}${line} ${text} ${line}${LINE}`
    }
    if(tag === 'pre') return `${LINE}${children(node, { ...context, pre: true })}${LINE}`
    if(/mso-list:[^;]*level\d+/.test(node.getAttribute('style') || '')) return convertOfficeList(node, context)
    if(tag === 'p') return convertBlock(node, context, rich ? LINE : PARAGRAPH)
    if(isBlock(node)) return convertBlock(node, context, LINE)
    return convertInline(node, context)
  }

  const text = finish(children(doc.body, {}))
  return { text, formatted }
}

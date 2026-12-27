const requiredMacros = ['include', 'age', 'dday', 'ruby', 'anchor', 'math', 'youtube', 'navertv', 'nicovideo', 'vote']

function numeric(value) {
  return String(value ?? '').trim().match(/^\d+(?:\.\d+)?/)?.[0] || ''
}

function size(value, unit) {
  const number = numeric(value)
  return number && `${number}${unit === '%' ? '%' : ''}`
}

function color(value) {
  const text = String(value ?? '').trim()
  return /^(?:[\da-f]{3}|[\da-f]{6})$/i.test(text) ? `#${text}` : text
}

export function imageMarkup(image) {
  const name = image.name.trim().replace(/^파일:/, '')
  const options = [
    image.widthEnabled && ['width', size(image.width, image.widthUnit)],
    image.heightEnabled && ['height', size(image.height, image.heightUnit)],
    image.alignEnabled && ['align', image.align],
    image.fitEnabled && ['object-fit', image.fit],
    image.backgroundEnabled && ['bgcolor', color(image.background)],
    image.radiusEnabled && ['border-radius', numeric(image.radius)],
    image.themeEnabled && ['theme', image.theme],
    image.antiAliasingEnabled && ['rendering', 'pixelated']
  ].filter(item => item && item[1]).map(item => item.join('=')).join('&')
  return `[[파일:${name}${options ? `|${options}` : ''}]]`
}

function seconds(value) {
  if(!value) return ''
  if(/^\d+s?$/.test(value)) return String(parseInt(value))
  const [, hour, minute, second] = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/) || []
  return String((Number(hour) || 0) * 3600 + (Number(minute) || 0) * 60 + (Number(second) || 0) || '')
}

export function parseVideo(input) {
  const text = String(input ?? '').trim()
  if(/^[\w-]{11}$/.test(text)) return { type: 'youtube', id: text }
  if(/^(?:sm|nm|so)\d+$/.test(text)) return { type: 'nicovideo', id: text }
  let url
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(?:www|m|music)\./, '')
  const path = url.pathname.split('/').filter(Boolean)
  if(host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id = host === 'youtu.be'
      ? path[0]
      : url.searchParams.get('v') || (['embed', 'shorts', 'live', 'v'].includes(path[0]) ? path[1] : null)
    if(!/^[\w-]{11}$/.test(id || '')) return null
    return {
      type: 'youtube',
      id,
      start: seconds(url.searchParams.get('start') || url.searchParams.get('t')),
      end: seconds(url.searchParams.get('end'))
    }
  }
  if(host === 'nico.ms' || /(?:^|\.)nicovideo\.jp$/.test(host)) {
    const id = path.find(item => /^(?:sm|nm|so)?\d+$/.test(item))
    return id ? { type: 'nicovideo', id } : null
  }
  if(host === 'tv.naver.com') {
    const id = path.find(item => /^\d+$/.test(item))
    return id ? { type: 'navertv', id } : null
  }
  return null
}

export function videoMarkup(video) {
  const parsed = parseVideo(video.url)
  if(!parsed) return null
  const options = [
    video.widthEnabled && ['width', size(video.width, video.widthUnit)],
    video.heightEnabled && ['height', numeric(video.height)],
    ['start', parsed.start],
    ['end', parsed.end]
  ].filter(item => item && item[1]).map(item => item.join('='))
  return `[${parsed.type}(${[parsed.id, ...options].join(', ')})]`
}

export function macroMarkup(type, value) {
  const name = type.trim()
  if(!name) return null
  if(value) return { text: `[${name}(${value})]` }
  if(!requiredMacros.includes(name.toLowerCase())) return { text: `[${name}]` }
  return { text: `[${name}()]`, cursor: name.length + 2 }
}

export function clearMarkup(text) {
  return text
    .replace(/\[\[((?:[^\\|\]]|\\.)+)(?:\|((?:[^\]]|\](?!\]))*))?\]\]/g, (match, target, label) => /^(?:파일|분류):/.test(target) ? match : label || target)
    .replace(/\[\*[^\s\]]*\s([^\]]*)\]/g, '$1')
    .replace(/\{\{\{#!(?:wiki|folding|syntax|if|style|html)[^\n]*\n?/g, '')
    .replace(/\{\{\{(?:[+-][1-5] |#[\w#,]+ )?/g, '')
    .replace(/\n?\}\}\}/g, '')
    .replace(/'{2,3}|~~|__|,,|\^\^|(?<!-)--(?!-)/g, '')
}

export function tableMarkup(rows, columns) {
  const row = `|| ${Array.from({ length: columns }, () => ' ').join(' || ')} ||`
  return Array.from({ length: rows }, () => row).join('\n')
}

export function countColumns(row) {
  const plain = row.replace(/\{\{\{.*?\}\}\}/g, '')
  const spans = [...plain.matchAll(/<-(\d+)>/g)].reduce((sum, match) => sum + Number(match[1]) - 1, 0)
  return Math.max(1, (plain.match(/\|\|/g)?.length || 2) - 1 + spans)
}

export function findTable(model, line) {
  const rows = []
  const starts = value => /^\|(?:\||[^|]+\|)/.test(value)
  const depth = (value, before) => {
    let count = before
    for(const token of value.match(/\{\{\{|\}\}\}/g) || []) count = token === '{{{' ? count + 1 : Math.max(0, count - 1)
    return count
  }
  let current = 1
  while(current <= model.getLineCount()) {
    const first = model.getLineContent(current)
    if(!starts(first)) {
      if(current >= line) return null
      rows.length = 0
      current++
      continue
    }
    let end = current
    let open = depth(first, 0)
    while((open || !model.getLineContent(end).endsWith('||') || (end === current && first.length <= 2)) && end < model.getLineCount()) {
      end++
      open = depth(model.getLineContent(end), open)
    }
    if(open || !model.getLineContent(end).endsWith('||')) {
      rows.length = 0
      current++
      continue
    }
    rows.push({ start: current, end })
    current = end + 1
    const next = current <= model.getLineCount() ? model.getLineContent(current) : ''
    if(starts(next)) continue
    if(line >= rows[0].start && line <= end) return rows
    rows.length = 0
    if(current > line) return null
  }
  return null
}

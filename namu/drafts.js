const prefix = 'thetree-editor-draft:'
const historySize = 10

function read(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function parse(value) {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function autosaveTime(key) {
  return parse(read(key))?.time || 0
}

function dropOldestAutosave(except) {
  const keys = Object.keys(localStorage)
    .filter(key => key.startsWith(prefix) && key.endsWith(':autosave') && key !== except)
    .sort((left, right) => autosaveTime(left) - autosaveTime(right))
  if(!keys.length) return false
  localStorage.removeItem(keys[0])
  return true
}

function write(key, value) {
  for(;;) {
    try {
      localStorage.setItem(key, value)
      return true
    } catch {
      try {
        if(!dropOldestAutosave(key)) return false
      } catch {
        return false
      }
    }
  }
}

export class Drafts {
  constructor(key) {
    this.key = prefix + key
  }

  get history() {
    const value = parse(read(`${this.key}:history`))
    return Array.isArray(value) ? value.filter(item => typeof item?.value === 'string') : []
  }

  get latest() {
    return read(this.key) ?? this.history[0]?.value ?? null
  }

  get autosave() {
    const value = read(`${this.key}:autosave`)
    if(value === null) return null
    const item = parse(value)
    return typeof item?.value === 'string' && item.time ? item : { time: null, value }
  }

  save(value) {
    const history = [{ time: Date.now(), value }, ...this.history.filter(item => item.value !== value)].slice(0, historySize)
    if(!write(this.key, value)) return false
    while(history.length && !write(`${this.key}:history`, JSON.stringify(history))) history.pop()
    return true
  }

  saveAuto(value) {
    return write(`${this.key}:autosave`, JSON.stringify({ time: Date.now(), value }))
  }

  remove(index) {
    const history = this.history
    const [removed] = history.splice(index, 1)
    if(!removed) return false
    write(`${this.key}:history`, JSON.stringify(history))
    if(read(this.key) === removed.value) {
      if(history.length) write(this.key, history[0].value)
      else localStorage.removeItem(this.key)
    }
    return true
  }
}

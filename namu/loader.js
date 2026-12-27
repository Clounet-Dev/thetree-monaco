import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import registerNamumark from './vs/languages/namumark'
import registerJson from './vs/languages/json'

const context = {
  text: key => key,
  document: () => ''
}

let loading = null

export function setEditorContext(values) {
  Object.assign(context, values)
}

export function loadMonaco() {
  loading ??= Promise.all([
    import('monaco-editor/esm/vs/editor/edcore.main.js'),
    import('monaco-editor/esm/vs/basic-languages/monaco.contribution.js')
  ]).then(([monaco]) => {
    self.MonacoEnvironment = {
      getWorker: () => new editorWorker()
    }
    registerJson(monaco)
    registerNamumark(monaco, context)
    return monaco
  }).catch(error => {
    loading = null
    throw error
  })
  return loading
}

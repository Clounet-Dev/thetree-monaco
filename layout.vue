<template>
  <section class="monaco-editor-shell" :class="{ 'theseed-dark-mode': theme === 'vs-dark', 'is-expanded': isExpanded }">
    <div class="format-toolbar" role="toolbar" :aria-label="editorText('toolbar')">
      <div class="toolbar-group">
        <GeneralButton class="toolbar-button" type="event" :title="editorText('undo')" @click="runCommand('undo')"><font-awesome-icon :icon="icons.undo"/></GeneralButton>
        <GeneralButton class="toolbar-button" type="event" :title="editorText('redo')" @click="runCommand('redo')"><font-awesome-icon :icon="icons.redo"/></GeneralButton>
        <div class="toolbar-divider"/>
        <GeneralButton class="toolbar-button" type="event" :title="editorText('findReplace')" @click="runCommand('actions.find')"><font-awesome-icon :icon="icons.search"/></GeneralButton>
        <div class="toolbar-divider"/>
        <ContextMenu :title="editorText('fontSize')" :popperClass="menuClass">
          <GeneralButton class="toolbar-button" type="event" :title="editorText('fontSize')"><font-awesome-icon :icon="icons.fontSize"/><font-awesome-icon class="toolbar-caret" :icon="icons.caretDown"/></GeneralButton>
            <template #menu><div><GeneralButton v-for="item in fontSizes" :key="item.value" type="event" class="font-size-option" @click="applyFontSize(item.value)"><span>{{editorText(item.key)}}</span><span class="font-size-preview" :class="`font-size-preview--${item.value.replace('-', 'minus')}`">Aa</span></GeneralButton></div></template>
        </ContextMenu>
        <ContextMenu :title="editorText('fontColor')" :popperClass="menuClass">
          <GeneralButton class="toolbar-button" type="event" :title="editorText('fontColor')"><font-awesome-icon :icon="icons.palette"/></GeneralButton>
          <template #menu>
            <div class="color-menu">
              <label for="editor-color">{{editorText('fontColor')}}</label>
              <div class="color-field"><InputField id="editor-color" v-model="color" type="color" class="color-picker-input"/><InputField v-model="color" type="text" class="color-text-input"/></div>
              <br><CheckBox v-model="darkColorEnabled">{{editorText('darkColor')}}</CheckBox>
              <div :key="String(darkColorEnabled)" class="color-field"><InputField id="editor-dark-color" v-model="darkColor" type="color" class="color-picker-input" :disabled="!darkColorEnabled"/><InputField v-model="darkColor" type="text" class="color-text-input" :disabled="!darkColorEnabled"/></div>
              <div class="insert-actions"><GeneralButton submit type="event" @click="insertColor">{{editorText('insert')}}</GeneralButton></div>
            </div>
          </template>
        </ContextMenu>
        <ContextMenu :title="editorText('alignment')" :popperClass="menuClass">
          <GeneralButton class="toolbar-button" type="event" :title="editorText('alignment')"><font-awesome-icon :icon="icons.align"/></GeneralButton>
          <template #menu><div class="vertical-menu"><GeneralButton v-for="item in alignments" :key="item.value" type="event" @click="insertWikiBlock('style', item.value)">{{editorText(item.key)}}</GeneralButton></div></template>
        </ContextMenu>
        <ContextMenu :title="editorText('folding')" :popperClass="menuClass">
          <GeneralButton class="toolbar-button" type="event" :title="editorText('folding')"><font-awesome-icon :icon="icons.fold"/></GeneralButton>
          <template #menu><div class="vertical-menu"><GeneralButton type="event" @click="insertWikiBlock('folding')">{{editorText('foldingInsert')}}</GeneralButton><GeneralButton type="event" @click="insertHorizontalRule">{{editorText('horizontalRule')}}</GeneralButton></div></template>
        </ContextMenu>
        <ContextMenu :title="editorText('table')" :popperClass="menuClass">
          <GeneralButton class="toolbar-button" type="event" :title="editorText('table')"><font-awesome-icon :icon="icons.table"/></GeneralButton>
          <template #menu><div class="table-menu"><label>{{editorText('tableRows')}}<InputField v-model="table.rows" type="number" min="1" max="20"/></label><label>{{editorText('tableColumns')}}<InputField v-model="table.columns" type="number" min="1" max="12"/></label><div class="table-actions"><GeneralButton type="event" @click="addTableRow">{{editorText('addTableRow')}}</GeneralButton><GeneralButton type="event" @click="addTableColumn">{{editorText('addTableColumn')}}</GeneralButton></div><div class="insert-actions"><GeneralButton submit type="event" @click="insertTable">{{editorText('insert')}}</GeneralButton></div></div></template>
        </ContextMenu>
        <div class="toolbar-divider"/>
        <GeneralButton class="toolbar-button" type="event" :title="editorText('bold')" @click="applyFormat('bold')"><font-awesome-icon :icon="icons.bold"/></GeneralButton>
        <GeneralButton class="toolbar-button italic" type="event" :title="editorText('italic')" @click="applyFormat('italic')"><font-awesome-icon :icon="icons.italic"/></GeneralButton>
        <GeneralButton class="toolbar-button strike" type="event" :title="editorText('strike')" @click="applyFormat('strike')"><font-awesome-icon :icon="icons.strike"/></GeneralButton>
        <GeneralButton class="toolbar-button" type="event" :title="editorText('subscript')" @click="applyFormat('subscript')"><font-awesome-icon :icon="icons.subscript"/></GeneralButton>
        <GeneralButton class="toolbar-button" type="event" :title="editorText('superscript')" @click="applyFormat('superscript')"><font-awesome-icon :icon="icons.superscript"/></GeneralButton>
        <GeneralButton class="toolbar-button" type="event" :title="editorText('underline')" @click="applyFormat('underline')"><font-awesome-icon :icon="icons.underline"/></GeneralButton>
      </div>
      <div class="toolbar-divider"/>
      <div class="toolbar-group">
        <ContextMenu :title="editorText('heading')" :popperClass="[...menuClass, 'heading-menu']">
          <GeneralButton class="toolbar-button" type="event" :title="editorText('heading')"><font-awesome-icon :icon="icons.heading"/><font-awesome-icon class="toolbar-caret" :icon="icons.caretDown"/></GeneralButton>
          <template #menu><div><GeneralButton v-for="level in 6" :key="level" type="event" class="heading-option" @click="applyHeading(level)"><span>{{editorText('headingLevel', { level })}}</span><span class="heading-preview">{{'='.repeat(level)}} {{editorText('headingLevel', { level })}} {{'='.repeat(level)}}</span></GeneralButton></div></template>
        </ContextMenu>
        <GeneralButton class="toolbar-button" type="event" :title="editorText('list')" @click.stop="applyLinePrefix(' * ')"><font-awesome-icon :icon="icons.list"/></GeneralButton>
        <GeneralButton class="toolbar-button" type="event" :title="editorText('orderedList')" @click.stop="applyLinePrefix(' 1. ')"><font-awesome-icon :icon="icons.listNumbers"/></GeneralButton>
        <GeneralButton class="toolbar-button" type="event" :title="editorText('quote')" @click="applyLinePrefix('> ')"><font-awesome-icon :icon="icons.quote"/></GeneralButton>
        <GeneralButton class="toolbar-button" type="event" :title="editorText('footnote')" @click.stop="applyFormat('footnote')"><font-awesome-icon :icon="icons.note"/></GeneralButton>
        <GeneralButton class="toolbar-button" type="event" :title="editorText('comment')" @click.stop="applyLinePrefix('## ')"><font-awesome-icon :icon="icons.hashtag"/></GeneralButton>
        <ContextMenu :title="editorText('macro')" :popperClass="menuClass">
          <GeneralButton class="toolbar-button" type="event" :title="editorText('macro')"><font-awesome-icon :icon="icons.macro"/></GeneralButton>
          <template #menu>
            <div class="macro-menu">
              <label for="editor-macro-type">{{editorText('macroType')}}</label>
              <InputField id="editor-macro-type" v-model="macro.type" type="text" list="macro-suggestions" :placeholder="editorText('macroType')" autocomplete="off"/>
              <datalist id="macro-suggestions"><option v-for="item in macroTypes" :key="item.value" :value="item.value">{{editorText(item.key)}}</option></datalist>
              <br>
              <InputField v-model="macro.value" type="text" :placeholder="editorText('content')"/>
              <div class="insert-actions"><GeneralButton submit type="event" @click="insertMacro">{{editorText('insert')}}</GeneralButton></div>
            </div>
          </template>
        </ContextMenu>
        <ContextMenu :title="editorText('syntaxHighlight')" :popperClass="menuClass">
          <GeneralButton class="toolbar-button" type="event" :title="editorText('syntaxHighlight')"><font-awesome-icon :icon="icons.code"/></GeneralButton>
          <template #menu>
            <div class="language-menu">
              <label for="editor-language">{{editorText('language')}}</label>
              <InputField id="editor-language" v-model="language" type="text" list="language-suggestions" :placeholder="editorText('search')" autocomplete="off" />
              <datalist id="language-suggestions">
                <option v-for="item in languages" :key="item.value" :value="item.value">{{item.value}} / {{item.label}}</option>
              </datalist>
              <div class="insert-actions"><GeneralButton submit type="event" @click="insertCodeBlock">{{editorText('insert')}}</GeneralButton></div>
            </div>
          </template>
        </ContextMenu>
        <div class="toolbar-divider"/>
      </div>
      <div class="toolbar-group">
        <ContextMenu :title="editorText('link')" :popperClass="menuClass">
          <GeneralButton class="toolbar-button" type="event" :title="editorText('link')"><font-awesome-icon :icon="icons.link"/></GeneralButton>
          <template #menu>
            <div :key="formVersion" class="insert-menu link-menu">
              <CheckBox :key="`target-${link.targetEnabled}`" class="menu-check" v-model="link.targetEnabled">{{editorText('destination')}}</CheckBox>
              <InputField v-model="link.target" type="text" @update:modelValue="link.targetEnabled = Boolean($event)"/>
              <CheckBox :key="`content-${link.contentEnabled}`" class="menu-check" v-model="link.contentEnabled">{{editorText('content')}}</CheckBox>
              <InputField v-model="link.content" type="text" @update:modelValue="link.contentEnabled = Boolean($event)"/>
              <div class="insert-actions"><GeneralButton submit type="event" @click="insertLink">{{editorText('insert')}}</GeneralButton></div>
            </div>
          </template>
        </ContextMenu>
        <ContextMenu :title="editorText('image')" :popperClass="menuClass">
          <GeneralButton class="toolbar-button" type="event" :title="editorText('image')"><font-awesome-icon :icon="icons.image"/></GeneralButton>
          <template #menu>
            <div :key="formVersion" class="insert-menu image-menu">
              <label>{{editorText('fileName')}}</label>
              <InputField ref="imageName" v-model="image.name" type="text" :hasError="imageNameError" @update:modelValue="imageNameError = false"/>
              <div class="field-grid">
                <CheckBox class="menu-check" v-model="image.widthEnabled">{{editorText('width')}}</CheckBox>
                <CheckBox class="menu-check" v-model="image.heightEnabled">{{editorText('height')}}</CheckBox>
                <div class="unit-field"><InputField :key="`width-${image.widthEnabled}`" v-model="image.width" type="text" :disabled="!image.widthEnabled"/><SelectMenu v-model="image.widthUnit" :disabled="!image.widthEnabled"><option value="px">px</option><option value="%">%</option></SelectMenu></div>
                <div class="unit-field"><InputField :key="`height-${image.heightEnabled}`" v-model="image.height" type="text" :disabled="!image.heightEnabled"/><SelectMenu v-model="image.heightUnit" :disabled="!image.heightEnabled"><option value="px">px</option><option value="%">%</option></SelectMenu></div>
              </div>
              <div class="field-grid">
                <CheckBox class="menu-check" v-model="image.alignEnabled">{{editorText('align')}}</CheckBox>
                <CheckBox class="menu-check" v-model="image.fitEnabled">{{editorText('fit')}}</CheckBox>
                <SelectMenu v-model="image.align" :disabled="!image.alignEnabled"><option value="">{{editorText('default')}}</option><option value="left">{{editorText('left')}}</option><option value="center">{{editorText('center')}}</option><option value="right">{{editorText('right')}}</option></SelectMenu>
                <SelectMenu v-model="image.fit" :disabled="!image.fitEnabled"><option value="">{{editorText('default')}}</option><option value="contain">contain</option><option value="cover">cover</option><option value="fill">fill</option><option value="none">none</option><option value="scale-down">scale-down</option></SelectMenu>
              </div>
              <div class="field-grid">
                <CheckBox class="menu-check" v-model="image.backgroundEnabled">{{editorText('backgroundColor')}}</CheckBox>
                <CheckBox class="menu-check" v-model="image.radiusEnabled">{{editorText('radius')}}</CheckBox>
                <div :key="`background-${image.backgroundEnabled}`" class="color-field image-background-field"><InputField v-model="image.background" type="color" class="color-picker-input" :disabled="!image.backgroundEnabled"/><InputField v-model="image.background" type="text" class="color-text-input" :disabled="!image.backgroundEnabled"/></div>
                <InputField :key="`radius-${image.radiusEnabled}`" v-model="image.radius" type="text" :disabled="!image.radiusEnabled"/>
              </div>
              <div class="field-grid">
                <CheckBox class="menu-check" v-model="image.themeEnabled">{{editorText('themeOnly')}}</CheckBox>
                <span class="menu-check">{{editorText('disableAntialiasing')}}</span>
                <SelectMenu v-model="image.theme" :disabled="!image.themeEnabled"><option value="">{{editorText('themeSelect')}}</option><option value="light">{{editorText('lightTheme')}}</option><option value="dark">{{editorText('darkTheme')}}</option></SelectMenu>
                <CheckBox class="menu-check" v-model="image.antiAliasingEnabled">{{editorText('use')}}</CheckBox>
              </div>
              <div class="insert-actions"><GeneralButton submit type="event" @click="insertImage">{{editorText('insert')}}</GeneralButton></div>
            </div>
          </template>
        </ContextMenu>
        <ContextMenu :title="editorText('video')" :popperClass="menuClass">
          <GeneralButton class="toolbar-button" type="event" :title="editorText('video')"><font-awesome-icon :icon="icons.video"/></GeneralButton>
          <template #menu>
            <div :key="formVersion" class="insert-menu video-menu">
              <label>{{editorText('destination')}}</label>
              <InputField v-model="video.url" type="text"/>
              <div class="field-grid video-size-grid">
                <CheckBox class="menu-check" v-model="video.widthEnabled">{{editorText('width')}}</CheckBox>
                <CheckBox class="menu-check" v-model="video.heightEnabled">{{editorText('height')}}</CheckBox>
                <div class="unit-field"><InputField :key="`width-${video.widthEnabled}`" v-model="video.width" type="text" :disabled="!video.widthEnabled"/><SelectMenu v-model="video.widthUnit" :disabled="!video.widthEnabled"><option value="px">px</option><option value="%">%</option></SelectMenu></div>
                <div class="unit-field"><InputField :key="`height-${video.heightEnabled}`" v-model="video.height" type="text" :disabled="!video.heightEnabled"/><SelectMenu v-model="video.heightUnit" :disabled="!video.heightEnabled"><option value="px">px</option></SelectMenu></div>
              </div>
              <div class="external-sites">
                <p>{{editorText('externalSites')}}</p>
                <ul class="external-sites-list"><li>{{editorText('naverTv')}}</li><li>{{editorText('niconico')}}</li><li>{{editorText('youtube')}}</li></ul>
              </div>
              <div class="insert-actions"><GeneralButton submit type="event" @click="insertVideo">{{editorText('insert')}}</GeneralButton></div>
            </div>
          </template>
        </ContextMenu>
        <div class="toolbar-divider"/>
      </div>
      <div class="toolbar-spacer"/>
      <ContextMenu :title="editorText('tools')" :popperClass="menuClass">
        <GeneralButton class="toolbar-button" type="event" :title="editorText('tools')"><font-awesome-icon :icon="icons.tools"/></GeneralButton>
        <template #menu><div class="document-tools-menu">
          <GeneralButton type="event" @click="saveDraft"><font-awesome-icon :icon="icons.save"/><span>{{editorText('saveDraft')}}</span></GeneralButton>
          <GeneralButton type="event" @click="loadDraft"><font-awesome-icon :icon="icons.load"/><span>{{editorText('loadDraft')}}</span></GeneralButton>
          <GeneralButton type="event" @click="copyDocumentTitle"><font-awesome-icon :icon="icons.copy"/><span>{{editorText('copyTitle')}}</span></GeneralButton>
          <GeneralButton type="event" @click="copyRaw"><font-awesome-icon :icon="icons.copy"/><span>{{editorText('copyRaw')}}</span></GeneralButton>
          <GeneralButton type="event" @click="clearFormatting"><font-awesome-icon :icon="icons.close"/><span>{{editorText('clearFormatting')}}</span></GeneralButton>
          <GeneralButton type="event" @click="showDraftList"><font-awesome-icon :icon="icons.load"/><span>{{editorText('draftHistory')}}</span></GeneralButton>
        </div></template>
      </ContextMenu>
    </div>

    <div v-show="!compareMode" ref="div" class="editor-surface"><div v-if="!ready" class="editor-loading">{{editorText(failed ? 'loadFailed' : 'loading')}}</div></div>
    <div v-show="compareMode" ref="compareDiv" class="editor-surface compare-surface"/>
    <footer class="editor-statusbar">
      <div class="statusbar-actions">
        <GeneralButton class="toolbar-button" type="event" :title="editorText(isExpanded ? 'collapse' : 'expand')" :aria-pressed="isExpanded" @click="toggleExpanded"><font-awesome-icon :icon="isExpanded ? icons.contract : icons.expand"/></GeneralButton>
        <div class="toolbar-divider"/>
        <GeneralButton class="toolbar-button toolbar-label" type="event" :title="editorText('compare')" :aria-pressed="compareMode" @click="toggleCompare"><font-awesome-icon :icon="icons.compare"/><span>{{editorText('compare')}}</span></GeneralButton>
      </div>
      <StatusInfo :status="status" :text="editorText"/>
    </footer>

  </section>
</template>
<script>
import { h, markRaw, nextTick } from 'vue'
import { hideAllPoppers } from 'floating-vue'
import GeneralButton from '@/components/generalButton'
import ContextMenu from '@/components/contextMenu'
import InputField from '@/components/form/inputField'
import SelectMenu from '@/components/selectMenu'
import CheckBox from '@/components/form/checkBox'
import { toast } from 'vue-sonner'
import StatusInfo from './statusInfo.vue'
import icons from './namu/icons'
import { alignments, fontSizes, languages, macroTypes } from './namu/options'
import { loadMonaco, setEditorContext } from './namu/loader'
import { convertHtml } from './namu/convert/html'
import { Drafts } from './namu/drafts'
import { QuickAccess } from './namu/toolbar/quickaccess'
import { clearMarkup, countColumns, findTable, imageMarkup, macroMarkup, tableMarkup, videoMarkup } from './namu/toolbar/markup'
import koLocale from './locale/ko.json'
import enLocale from './locale/en.json'

const autoSaveInterval = 30000
const markerLimit = 50

const formats = {
  bold: `'''`,
  italic: `''`,
  strike: '~~',
  underline: '__',
  subscript: ',,',
  superscript: '^^',
  code: { open: '{{{', close: '}}}' },
  link: { open: '[[', close: ']]' },
  file: { open: '[[파일:', close: ']]' },
  footnote: { open: '[* ', close: ']' },
  include: { open: '[include(', close: ')]' },
  video: { open: '[youtube(', close: ')]' }
}

function emptyLink() {
  return {
    target: '',
    content: '',
    targetEnabled: false,
    contentEnabled: false
  }
}

function emptyImage() {
  return {
    name: '',
    width: '',
    height: '',
    widthUnit: 'px',
    heightUnit: 'px',
    align: '',
    fit: '',
    background: '#ffffff',
    radius: '',
    theme: '',
    widthEnabled: false,
    heightEnabled: false,
    alignEnabled: false,
    fitEnabled: false,
    backgroundEnabled: false,
    radiusEnabled: false,
    themeEnabled: false,
    antiAliasingEnabled: false
  }
}

function emptyVideo() {
  return {
    url: '',
    width: '',
    height: '',
    widthUnit: 'px',
    heightUnit: 'px',
    widthEnabled: false,
    heightEnabled: false
  }
}

function toLf(value) {
  return value.replace(/\r\n?/g, '\n')
}

export default {
  components: {
    FontAwesomeIcon: {
      props: { icon: Object },
      render() {
        const [width, height, , , path] = this.icon.icon
        const paths = Array.isArray(path) ? path : [path]
        return h('svg', {
          viewBox: `0 0 ${width} ${height}`,
          'aria-hidden': 'true',
          focusable: 'false',
          fill: 'currentColor'
        }, paths.map(value => h('path', { d: value })))
      }
    },
    ContextMenu,
    InputField,
    SelectMenu,
    CheckBox,
    GeneralButton,
    StatusInfo
  },
  pluginInfo: {
    name: 'thetree-monaco',
    label: '편집기',
    buttons: []
  },
  data() {
    return {
      icons: markRaw(icons),
      fontSizes: markRaw(fontSizes),
      alignments: markRaw(alignments),
      macroTypes: markRaw(macroTypes),
      languages: markRaw(languages),
      language: '',
      interfaceLanguage: this.detectLanguage(),
      ready: false,
      failed: false,
      formVersion: 0,
      isExpanded: false,
      compareMode: false,
      color: '#000000',
      darkColor: '#ffffff',
      darkColorEnabled: false,
      table: { rows: '2', columns: '2' },
      link: emptyLink(),
      image: emptyImage(),
      imageNameError: false,
      video: emptyVideo(),
      macro: { type: 'include', value: '' },
      status: {
        characters: 0,
        charactersNoSpaces: 0,
        lines: 1,
        line: 1,
        column: 1
      }
    }
  },
  computed: {
    theme() {
      return this.$store.state.currentTheme === 'dark' ? 'vs-dark' : 'vs'
    },
    menuClass() {
      return ['context-menu', 'max-size', 'editor-context-menu', { 'theseed-dark-mode-context-menu': this.theme === 'vs-dark' }]
    }
  },
  watch: {
    theme(value) {
      this.monaco?.editor.setTheme(value)
    },
    isExpanded(value) {
      this.lockScroll(value)
      this.expandedKey?.set(value)
      nextTick(() => this.relayout())
    }
  },
  created() {
    this.editor = null
    this.model = null
    this.monaco = null
    this.quickaccess = null
    this.diffEditor = null
    this.originalModel = null
    this.source = this.$store.state.viewData.content ?? ''
    this.sourceVersion = null
    this.originalContent = this.source
    this.disposed = false
  },
  async mounted() {
    window.addEventListener('keydown', this.handleKeydown)
    this.$refs.div.addEventListener('paste', this.handlePaste, true)
    this.$i18next?.on?.('languageChanged', this.updateLanguage)
    this.updateLanguage()
    this.autoSaveTimer = window.setInterval(this.autoSaveDraft, autoSaveInterval)

    let monaco
    try {
      monaco = await loadMonaco()
    } catch(error) {
      console.error(error)
      this.failed = true
      return
    }
    if(this.disposed) return
    this.createEditor(monaco)
  },
  beforeUnmount() {
    this.disposed = true
    window.removeEventListener('keydown', this.handleKeydown)
    this.$refs.div.removeEventListener('paste', this.handlePaste, true)
    this.$i18next?.off?.('languageChanged', this.updateLanguage)
    window.clearInterval(this.autoSaveTimer)
    window.clearTimeout(this.countTimer)
    window.clearTimeout(this.validateTimer)
    if(this.isExpanded) this.lockScroll(false)
    this.source = this.getValue()
    this.closeCompare()
    this.editor?.dispose()
    this.model?.dispose()
    this.editor = null
    this.model = null
  },
  methods: {
    createEditor(monaco) {
      this.monaco = monaco
      setEditorContext({
        text: this.editorText,
        document: () => this.getDocumentInfo().title
      })
      this.model = monaco.editor.createModel(toLf(this.source), 'namumark')
      this.model.setEOL(monaco.editor.EndOfLineSequence.LF)
      this.sourceVersion = this.model.getAlternativeVersionId()
      this.editor = monaco.editor.create(this.$refs.div, {
        model: this.model,
        automaticLayout: true,
        wordWrap: 'on',
        renderWhitespace: 'all',
        fontFamily: 'D2Coding, Consolas, "나눔고딕코딩", "Courier New", monospace',
        minimap: { enabled: false },
        theme: this.theme
      })
      this.quickaccess = new QuickAccess(this.editor, monaco)
      this.expandedKey = this.editor.createContextKey('namumarkExpanded', this.isExpanded)
      this.editor.addAction({
        id: 'namumark.collapse',
        label: this.editorText('collapse'),
        keybindings: [monaco.KeyCode.Escape],
        precondition: 'namumarkExpanded',
        keybindingContext: 'namumarkExpanded && !suggestWidgetVisible && !findWidgetVisible && !inSnippetMode && !editorHasMultipleSelections && !editorHasSelection',
        run: () => {
          this.isExpanded = false
        }
      })
      this.editor.onDidChangeModelContent(() => {
        this.status.lines = this.model.getLineCount()
        this.scheduleCount()
        this.scheduleValidation()
      })
      this.editor.onDidChangeCursorPosition(({ position }) => {
        this.status.line = position.lineNumber
        this.status.column = position.column
      })
      this.status.lines = this.model.getLineCount()
      this.updateCount()
      this.validateSyntax()
      this.ready = true
    },
    relayout() {
      this.editor?.layout()
      this.diffEditor?.layout()
    },
    lockScroll(value) {
      document.documentElement.style.overflow = value ? 'hidden' : ''
    },
    handleKeydown(event) {
      if(event.defaultPrevented || event.isComposing) return
      const inside = this.$el.contains(event.target) || (this.isExpanded && event.target === document.body)
      if(!inside) return
      const key = event.key.toLowerCase()
      const command = (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey
      if(command && key === 's') {
        event.preventDefault()
        this.saveDraft()
      } else if(command && key === 'o') {
        event.preventDefault()
        this.loadDraft()
      } else if(key === 'f11') {
        event.preventDefault()
        this.toggleExpanded()
      } else if(key === 'escape' && this.isExpanded) {
        event.preventDefault()
        this.isExpanded = false
      }
    },
    handlePaste(event) {
      const data = event.clipboardData
      if(!data || !this.editor?.hasTextFocus() || data.types.includes('vscode-editor-data')) return
      const html = data.getData('text/html')
      if(!html) return
      const { text, formatted } = convertHtml(html, { origin: window.location.origin })
      if(!formatted || !text.trim()) return
      event.preventDefault()
      event.stopImmediatePropagation()
      this.edit('paste', this.editor.getSelections().map(range => ({ range, text })))
      this.editor.revealPosition(this.editor.getPosition())
    },
    detectLanguage() {
      const language = this.$i18next?.language
        || (typeof document !== 'undefined' && document.cookie.match(/(?:^|; )thetree\.lang=([^;]*)/)?.[1])
        || this.$store.state.config?.lang
        || 'ko'
      return String(language).split('-')[0]
    },
    updateLanguage() {
      this.interfaceLanguage = this.detectLanguage()
    },
    currentLocale() {
      return this.interfaceLanguage === 'en' ? 'en-US' : 'ko-KR'
    },
    editorText(key, values = {}) {
      const locale = this.interfaceLanguage === 'en' ? enLocale : koLocale
      const text = locale[key] || koLocale[key] || key
      return text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? `{${name}}`)
    },
    getValue() {
      if(!this.model || this.model.getAlternativeVersionId() === this.sourceVersion) return this.source
      return this.model.getValue()
    },
    setValue(value) {
      const source = String(value ?? '')
      if(!this.model) {
        this.source = source
        return
      }
      const text = toLf(source)
      if(this.model.getValue() !== text) {
        this.editor.pushUndoStop()
        this.model.pushEditOperations(this.editor.getSelections(), [{ range: this.model.getFullModelRange(), text }], () => null)
        this.editor.pushUndoStop()
        this.editor.setPosition({ lineNumber: 1, column: 1 })
      }
      this.source = source
      this.sourceVersion = this.model.getAlternativeVersionId()
    },
    edit(name, operations, getSelections) {
      const { Selection } = this.monaco
      this.editor.focus()
      this.editor.pushUndoStop()
      this.editor.executeEdits(name, operations, getSelections || (inverse => inverse.map(({ range }) => new Selection(range.endLineNumber, range.endColumn, range.endLineNumber, range.endColumn))))
      this.editor.pushUndoStop()
    },
    runCommand(name) {
      if(!this.editor) return
      this.editor.focus()
      this.editor.trigger('toolbar', name)
    },
    onButtonClick(name) {
      this.applyFormat(name)
    },
    applyFormat(name, value) {
      if(!this.editor) return
      let bracket = formats[name]
      if(name === 'size') bracket = { open: `{{{${value.startsWith('-') ? '' : '+'}${value} `, close: '}}}' }
      if(name === 'color') bracket = { open: `{{{#${[value.color, value.darkColor].filter(Boolean).map(item => item.trim().replace('#', '')).join(',#')} `, close: '}}}' }
      if(bracket) this.quickaccess.apply({ bracket })
    },
    applyFontSize(value) {
      this.applyFormat('size', value)
      hideAllPoppers()
    },
    insertColor() {
      this.applyFormat('color', { color: this.color, darkColor: this.darkColorEnabled ? this.darkColor : null })
      hideAllPoppers()
    },
    insertWikiBlock(type, value = '') {
      if(!this.editor) return
      const content = this.getSelectedText()
      const opening = type === 'folding'
        ? `{{{#!folding [ ${this.editorText('foldingTitle')} ]\n`
        : `{{{#!wiki style="text-align: ${value}"\n`
      this.replaceSelection(`${opening}${content}\n}}}`, opening.length + content.length)
      hideAllPoppers()
    },
    insertHorizontalRule() {
      this.insertLines('----', true)
      hideAllPoppers()
    },
    insertTable() {
      const rows = Math.max(1, Math.min(20, Number(this.table.rows) || 2))
      const columns = Math.max(1, Math.min(12, Number(this.table.columns) || 2))
      this.insertLines(tableMarkup(rows, columns))
      hideAllPoppers()
    },
    addTableRow() {
      if(!this.editor) return
      const line = this.editor.getPosition().lineNumber
      const rows = findTable(this.model, line)
      if(!rows) {
        this.insertLines(tableMarkup(1, Math.max(1, Math.min(12, Number(this.table.columns) || 2))))
        return
      }
      const row = rows.find(item => line >= item.start && line <= item.end)
      const columns = Math.max(...rows.map(item => countColumns(this.rowText(item))))
      const column = this.model.getLineMaxColumn(row.end)
      const { Range, Selection } = this.monaco
      this.edit('table', [{
        range: new Range(row.end, column, row.end, column),
        text: `\n${tableMarkup(1, columns)}`
      }], () => [new Selection(row.end + 1, 4, row.end + 1, 4)])
    },
    addTableColumn() {
      if(!this.editor) return
      const rows = findTable(this.model, this.editor.getPosition().lineNumber)
      if(!rows) {
        this.showToast(this.editorText('tableRequired'))
        return
      }
      const selections = this.editor.getSelections()
      this.edit('table', rows.map(row => {
        const column = this.model.getLineMaxColumn(row.end)
        return { range: new this.monaco.Range(row.end, column, row.end, column), text: '   ||' }
      }), () => selections)
    },
    rowText(row) {
      return this.model.getValueInRange(new this.monaco.Range(row.start, 1, row.end, this.model.getLineMaxColumn(row.end)))
    },
    getSelectedText() {
      return this.model.getValueInRange(this.editor.getSelection())
    },
    replaceSelection(text, cursorOffset = null) {
      this.replaceRange(this.editor.getSelection(), text, cursorOffset)
    },
    insertAfterSelection(text) {
      const { endLineNumber, endColumn } = this.editor.getSelection()
      this.replaceRange(new this.monaco.Range(endLineNumber, endColumn, endLineNumber, endColumn), text)
    },
    replaceRange(range, text, cursorOffset = null) {
      const start = this.model.getOffsetAt({ lineNumber: range.startLineNumber, column: range.startColumn })
      this.edit('toolbar', [{ range, text }], () => {
        const { lineNumber, column } = this.model.getPositionAt(start + (cursorOffset ?? text.length))
        return [new this.monaco.Selection(lineNumber, column, lineNumber, column)]
      })
      this.editor.revealPosition(this.editor.getPosition())
    },
    insertLines(text, nextLine = false) {
      if(!this.editor) return
      const { endLineNumber: line, endColumn: column } = this.editor.getSelection()
      const content = this.model.getLineContent(line)
      const before = content.slice(0, column - 1)
      const after = content.slice(column - 1)
      const lead = before.trim() ? '\n' : ''
      const trail = after.trim() || nextLine ? '\n' : ''
      const range = new this.monaco.Range(line, lead ? column : 1, line, column)
      this.replaceRange(range, `${lead}${text}${trail}`, nextLine ? null : lead.length + text.length)
    },
    clearFormatting() {
      if(!this.editor) return
      hideAllPoppers()
      const selections = this.editor.getSelections()
      if(selections.every(selection => selection.isEmpty())) {
        this.showToast(this.editorText('selectionRequired'))
        return
      }
      this.edit('clear-formatting', selections.map(range => ({
        range,
        text: clearMarkup(this.model.getValueInRange(range))
      })), inverse => inverse.map(({ range }) => this.monaco.Selection.liftSelection(range)))
    },
    insertCodeBlock() {
      if(!this.editor) return
      const language = this.language.trim()
      const opening = language ? `{{{#!syntax ${language}\n` : '{{{\n'
      const content = this.getSelectedText()
      this.replaceSelection(`${opening}${content}\n}}}`, opening.length + content.length)
      hideAllPoppers()
    },
    insertMacro() {
      if(!this.editor) return
      const selected = this.getSelectedText()
      const macro = macroMarkup(this.macro.type, this.macro.value.trim() || selected)
      if(!macro) return
      if(this.macro.value.trim()) this.insertAfterSelection(macro.text)
      else this.replaceSelection(macro.text, macro.cursor)
      this.macro.value = ''
      hideAllPoppers()
    },
    insertLink() {
      if(!this.editor) return
      const selected = this.getSelectedText()
      const target = (this.link.targetEnabled && this.link.target.trim()) || selected
      const content = (this.link.contentEnabled && this.link.content.trim()) || (target === selected ? '' : selected)
      if(target) this.replaceSelection(`[[${target}${content && content !== target ? `|${content}` : ''}]]`)
      else this.applyFormat('link')
      this.link = emptyLink()
      this.closeForm()
    },
    insertImage() {
      if(!this.editor) return
      if(!this.image.name.trim().replace(/^파일:/, '')) {
        this.imageNameError = true
        this.showToast(this.editorText('fileRequired'))
        this.$refs.imageName?.focus()
        return
      }
      this.insertAfterSelection(imageMarkup(this.image))
      this.image = emptyImage()
      this.closeForm()
    },
    insertVideo() {
      if(!this.editor) return
      const text = videoMarkup(this.video)
      if(!text) {
        this.showToast(this.editorText('invalidVideo'))
        return
      }
      this.insertAfterSelection(text)
      this.video = emptyVideo()
      this.closeForm()
    },
    closeForm() {
      this.formVersion++
      hideAllPoppers()
    },
    getDrafts() {
      const section = new URLSearchParams(window.location.search).get('section')
      return new Drafts(`${window.location.pathname}${section ? `?section=${section}` : ''}`)
    },
    getDocumentInfo() {
      const pageData = this.$store.state.page?.data || {}
      const document = this.$store.state.viewData?.document || pageData.document
      const title = typeof document === 'string'
        ? document
        : document?.title
          ? document.namespace && document.namespace !== '문서' ? `${document.namespace}:${document.title}` : document.title
          : this.$store.state.page?.title || this.$route?.params?.page || ''
      const rev = this.$route?.query?.rev || pageData.rev || ''
      return { title, rev }
    },
    async copyText(value) {
      try {
        await navigator.clipboard.writeText(value)
        return
      } catch {}
      const textarea = document.createElement('textarea')
      textarea.value = value
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const copied = document.execCommand('copy')
      textarea.remove()
      if(!copied) throw new Error('Copy failed')
    },
    showToast(message) {
      const dark = this.theme === 'vs-dark'
      toast(message, {
        style: dark
          ? { background: 'var(--dark-article-background-color, var(--article-background-color, #1c1d1f))', border: '1px solid #484848', color: '#e0e0e0' }
          : { background: 'var(--light-article-background-color, var(--article-background-color, #fff))', border: '1px solid #d5d5d5', color: '#212529' }
      })
    },
    saveDraft() {
      const saved = this.getDrafts().save(this.getValue())
      this.showToast(this.editorText(saved ? 'draftSaved' : 'draftFailed'))
      hideAllPoppers()
    },
    autoSaveDraft() {
      if(!this.model) return
      const version = this.model.getAlternativeVersionId()
      if(version === (this.autoSavedVersion ?? this.sourceVersion)) return
      const value = this.getValue()
      if(!value || value === this.originalContent) return
      if(this.getDrafts().saveAuto(value)) this.autoSavedVersion = version
    },
    loadDraft() {
      const draft = this.getDrafts().latest
      if(draft !== null) this.restoreDraft(draft)
      else this.showToast(this.editorText('noDraft'))
      hideAllPoppers()
    },
    restoreDraft(value) {
      this.setValue(value)
      this.showToast(this.editorText('draftLoaded'))
    },
    showDraftList() {
      hideAllPoppers()
      const drafts = this.getDrafts()
      const { autosave, history } = drafts
      if(!history.length && !autosave) {
        this.showToast(this.editorText('noDraft'))
        return
      }
      const formatTime = time => time ? new Date(time).toLocaleString(this.currentLocale()) : ''
      const lines = history.map((item, index) => `${index + 1}. ${formatTime(item.time)}`)
      if(autosave) lines.unshift(`0. ${this.editorText('autoSaved')} ${formatTime(autosave.time)}`.trim())
      const answer = window.prompt(`${this.editorText('draftPrompt')}\n\n${lines.join('\n')}`)?.trim()
      if(!/^-?\d+$/.test(answer || '')) return
      const number = Number(answer)
      if(answer === '0' && autosave) this.restoreDraft(autosave.value)
      else if(number > 0 && history[number - 1]) this.restoreDraft(history[number - 1].value)
      else if(number < 0 && drafts.remove(-number - 1)) this.showToast(this.editorText('draftDeleted'))
    },
    async copyDocumentTitle() {
      const { title, rev } = this.getDocumentInfo()
      hideAllPoppers()
      if(!title) return
      try {
        await this.copyText(title)
        this.showToast(this.editorText(rev ? 'copiedDocumentTitleWithRev' : 'copiedDocumentTitle', { title, rev }))
      } catch {
        this.showToast(this.editorText('copyFailed'))
      }
    },
    async copyRaw() {
      const { title, rev } = this.getDocumentInfo()
      hideAllPoppers()
      try {
        await this.copyText(this.getValue())
        this.showToast(this.editorText(rev ? 'copiedRawContentWithRev' : 'copiedRawContent', { title, rev }))
      } catch {
        this.showToast(this.editorText('copyFailed'))
      }
    },
    selectedLines(selection) {
      const last = selection.endLineNumber > selection.startLineNumber && selection.endColumn === 1
        ? selection.endLineNumber - 1
        : selection.endLineNumber
      return Array.from({ length: last - selection.startLineNumber + 1 }, (_, index) => selection.startLineNumber + index)
    },
    applyLinePrefix(prefix) {
      if(!this.editor) return
      const { Range } = this.monaco
      const lines = [...new Set(this.editor.getSelections().flatMap(this.selectedLines))]
      const toggles = prefix !== '> ' && lines.every(line => this.model.getLineContent(line).startsWith(prefix))
      this.editor.focus()
      this.editor.pushUndoStop()
      this.editor.executeEdits('toolbar', lines.map(line => toggles
        ? { range: new Range(line, 1, line, prefix.length + 1), text: '' }
        : { range: new Range(line, 1, line, 1), text: prefix, forceMoveMarkers: true }))
      this.editor.pushUndoStop()
    },
    applyHeading(level) {
      if(!this.editor) return
      const { Range, Selection } = this.monaco
      const marks = '='.repeat(level)
      const sample = this.editorText('headingLevel', { level })
      const lines = [...new Set(this.editor.getSelections().flatMap(this.selectedLines))]
      const operations = []
      for(const line of lines) {
        const content = this.model.getLineContent(line).replace(/^=+#?\s*|\s*#?=+\s*$/g, '').trim()
        if(!content && lines.length > 1) continue
        const title = !content || /^(?:[1-6]단계|Level [1-6])$/.test(content) ? sample : content
        operations.push({
          range: new Range(line, 1, line, this.model.getLineMaxColumn(line)),
          text: `${marks} ${title} ${marks}`
        })
      }
      if(!operations.length) return
      this.edit('toolbar', operations, inverse => inverse.map(({ range }) => new Selection(
        range.startLineNumber,
        level + 2,
        range.endLineNumber,
        range.endColumn - level - 1
      )))
      hideAllPoppers()
    },
    toggleExpanded() {
      this.isExpanded = !this.isExpanded
    },
    closeCompare() {
      this.diffEditor?.dispose()
      this.originalModel?.dispose()
      this.diffEditor = null
      this.originalModel = null
    },
    async toggleCompare() {
      if(!this.editor) return
      this.compareMode = !this.compareMode
      if(!this.compareMode) {
        this.closeCompare()
        await nextTick()
        this.editor?.layout()
        return
      }
      await nextTick()
      if(this.disposed || !this.compareMode || this.diffEditor) return
      this.originalModel = this.monaco.editor.createModel(toLf(this.originalContent), 'namumark')
      this.diffEditor = this.monaco.editor.createDiffEditor(this.$refs.compareDiv, {
        automaticLayout: true,
        minimap: { enabled: false },
        readOnly: true,
        renderSideBySide: true,
        theme: this.theme
      })
      this.diffEditor.setModel({ original: this.originalModel, modified: this.model })
    },
    scheduleCount() {
      window.clearTimeout(this.countTimer)
      this.countTimer = window.setTimeout(this.updateCount, 120)
    },
    updateCount() {
      if(!this.model) return
      const value = this.model.getValue()
      this.status.characters = value.length
      this.status.charactersNoSpaces = value.length - (value.match(/\s+/g)?.reduce((sum, item) => sum + item.length, 0) || 0)
    },
    scheduleValidation() {
      window.clearTimeout(this.validateTimer)
      this.validateTimer = window.setTimeout(this.validateSyntax, 400)
    },
    validateSyntax() {
      if(!this.model) return
      const opened = []
      const unmatched = []
      const lineCount = this.model.getLineCount()
      for(let line = 1; line <= lineCount; line++) {
        const content = this.model.getLineContent(line)
        if(!opened.length && content.startsWith('##')) continue
        for(const match of content.matchAll(/\\[^}]|\{\{\{|\}\}\}/g)) {
          if(match[0][0] === '\\') continue
          const item = { line, column: match.index + 1 }
          if(match[0] === '{{{') opened.push(item)
          else if(!opened.pop()) unmatched.push(item)
        }
      }
      this.monaco.editor.setModelMarkers(this.model, 'namumark', [...unmatched, ...opened].slice(0, markerLimit).map(({ line, column }) => ({
        severity: this.monaco.MarkerSeverity.Warning,
        message: this.editorText('syntaxUnbalanced'),
        startLineNumber: line,
        startColumn: column,
        endLineNumber: line,
        endColumn: column + 3
      })))
    }
  }
}
</script>

<style scoped>
section {
  background: var(--light-article-background-color, var(--article-background-color, #fff));
  color: var(--light-text-color, var(--text-color, #212529));
  display: flex;
  flex-direction: column;
  height: 34rem;
  width: 100%;
  border-radius: 4px;
}

.editor-toolbar,
.format-toolbar,
.editor-statusbar {
  align-items: center;
  background: var(--light-article-background-color, var(--article-background-color, #fff));
  border-color: #dfe1e2;
  display: flex;
  min-height: 2.35rem;
  padding: 0 .35rem;
}

.format-toolbar {
  border-bottom: 1px solid;
  flex: 0 0 auto;
  min-height: 2.65rem;
  position: relative;
  z-index: 2;
}

.toolbar-group { align-items: center; display: flex; }
.toolbar-button {
  border: 0;
  background: transparent !important;
  align-items: center;
  border-radius: 4px;
  color: inherit;
  display: inline-flex;
  gap: 0;
  height: 1.95rem;
  justify-content: center;
  min-width: 2rem;
  padding: 0 .4rem;
}
.toolbar-button:hover {
  background: var(--light-hover-background-color, var(--hover-background-color, #f0f0f0)) !important;
}
.toolbar-button svg { height: .95rem; vertical-align: middle; width: .95rem; }
.toolbar-label { padding: 0 .55rem; }
.toolbar-icon { font-size: 1.05rem; line-height: 1; }
.toolbar-caret { font-size: .7rem; margin-left: .35rem; }
.italic { font-style: italic; }
.strike { text-decoration: line-through; }
.toolbar-divider { background: #dfe1e2; height: 19.5838px; margin: 0 .35rem; width: 2px; }
.toolbar-spacer { flex: 1; }
.editor-surface {
  flex: 1;
  font-family: D2Coding, Consolas, "나눔고딕코딩", "Courier New", monospace;
  min-height: 0;
  width: 100%;
  --vscode-editorCodeLens-lineHeight: 16px;
  --vscode-editorCodeLens-fontSize: 12px;
  --vscode-editorCodeLens-fontFeatureSettings: "liga" off, "calt" off;
}
.editor-statusbar { border-top: 1px solid #dfe1e2; color: var(--light-text-color, var(--text-color, #212529)); justify-content: space-between; min-height: 1.8rem; font-size: .8rem; font-family: monospace; }
.editor-statusbar .toolbar-divider { height: 15px; margin: 0 .55rem; }
.statusbar-actions { align-items: center; display: flex; min-width: 0; }
.statusbar-actions { flex: 0 0 auto; }
.statusbar-actions .toolbar-button { min-height: 1.8rem; gap: .5rem; font-family: initial; }
.statusbar-actions .toolbar-divider { margin: 0 .35rem; }
.is-expanded {
  height: 100vh;
  left: 0;
  overflow: hidden;
  top: 0;
  position: fixed;
  width: 100vw;
  z-index: 1000;
}
.is-expanded .format-toolbar {
  display: flex;
  flex: 0 0 2.65rem;
  min-height: 2.65rem;
  position: relative;
  visibility: visible;
  z-index: 100;
}
.editor-loading {
  align-items: center;
  color: #6c757d;
  display: flex;
  font-family: initial;
  font-size: .9rem;
  height: 100%;
  justify-content: center;
}
.compare-surface {
  min-height: 20rem;
}
:global(.editor-context-menu) {
  max-width: unset !important;
  padding: 12px;
}
:global(.editor-context-menu:has(.insert-menu)) {
  min-width: 20rem;
  width: 20rem;
}
:global(.editor-context-menu:has(.image-menu)) {
  width: 22rem;
}
:global(.editor-context-menu .insert-menu) {
  color: var(--light-text-color, var(--text-color, #212529));
  display: flex;
  flex-direction: column;
  gap: .45rem;
  min-width: 0;
}
:global(.editor-context-menu .insert-menu > label:not(.menu-check)) {
  margin: 0 !important;
  padding: 0 !important;
}
:global(.editor-context-menu .insert-menu .input),
:global(.editor-context-menu .insert-menu select) {
  box-sizing: border-box;
  min-width: 0;
  width: 100%;
}
:global(.editor-context-menu .insert-menu .menu-check) {
  align-items: center;
  display: inline-flex;
  min-width: 0;
  overflow: hidden;
  padding: 0 !important;
  white-space: nowrap;
}
:global(.editor-context-menu .insert-menu .menu-check span) {
  overflow: hidden;
  text-overflow: ellipsis;
}
:global(.editor-context-menu .insert-menu .field-grid) {
  align-items: center;
  display: grid;
  gap: .4rem;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
}
:global(.editor-context-menu .insert-menu .unit-field) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 4.2rem;
  min-width: 0;
}
:global(.editor-context-menu .insert-menu .unit-field .input) {
  border-bottom-right-radius: 0;
  border-top-right-radius: 0;
}
:global(.editor-context-menu .insert-menu .unit-field select) {
  border-left: 0;
  border-bottom-left-radius: 0;
  border-top-left-radius: 0;
}
:global(.editor-context-menu .insert-menu > button) {
  align-self: flex-end;
  flex: 0 0 auto !important;
  margin: .55rem 0 0 !important;
  min-width: 4rem;
  padding: .3rem .75rem !important;
}
:global(.editor-context-menu .document-tools-menu) {
  box-sizing: border-box;
  display: flex !important;
  flex-direction: column;
  min-width: 12rem;
  overflow: hidden;
}
:global(.editor-context-menu .document-tools-menu button),
:global(.editor-context-menu .document-tools-menu a) {
  align-items: center;
  display: flex;
  gap: .5rem;
  justify-content: flex-start !important;
  margin: .125rem .25rem !important;
  width: auto;
  align-self: stretch;
}
:global(.editor-context-menu .document-tools-menu svg) {
  width: 1rem;
}
:global(.editor-context-menu .document-tools-menu button),
:global(.editor-context-menu .document-tools-menu a) {
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  font-weight: 400;
  text-decoration: none !important;
}
:global(.editor-context-menu .document-tools-menu button:hover),
:global(.editor-context-menu .document-tools-menu a:hover) {
  background: var(--light-hover-background-color, #f0f0f0) !important;
}
:global(.editor-context-menu.theseed-dark-mode-context-menu .document-tools-menu button:hover),
:global(.editor-context-menu.theseed-dark-mode-context-menu .document-tools-menu a:hover) {
  background: var(--dark-hover-background-color, #2d2f34) !important;
  color: var(--dark-text-color, #e0e0e0) !important;
}
:global(.editor-context-menu.heading-menu) {
  min-width: 14rem;
  width: 14rem;
}
:global(.editor-context-menu .heading-option) {
  align-items: center;
  display: flex;
  justify-content: space-between !important;
  width: 100%;
}
:global(.editor-context-menu .heading-option),
:global(.editor-context-menu .font-size-option){
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  font-weight: 400;
  line-height: 1.5;
  text-decoration: none !important;
}
:global(.editor-context-menu .heading-option:hover),
:global(.editor-context-menu .font-size-option:hover) {
  background: var(--light-hover-background-color, #f0f0f0) !important;
  color: inherit !important;
}
:global(.editor-context-menu .heading-preview) {
  background: var(--light-article-background-color, #f0f0f0);
  border-radius: 4px;
  color: #777;
  font-size: .75rem;
  padding: .2rem .4rem;
}
:global(.editor-context-menu .font-size-option) {
  align-items: center;
  display: flex;
  justify-content: space-between !important;
  width: 100%;
}
:global(.editor-context-menu .font-size-preview) {
  color: #777;
  padding-left: .75rem;
}
:global(.editor-context-menu .font-size-preview--minus5) { font-size: .5rem; }
:global(.editor-context-menu .font-size-preview--minus4) { font-size: .6rem; }
:global(.editor-context-menu .font-size-preview--minus3) { font-size: .7rem; }
:global(.editor-context-menu .font-size-preview--minus2) { font-size: .8rem; }
:global(.editor-context-menu .font-size-preview--minus1) { font-size: .9rem; }
:global(.editor-context-menu .font-size-preview--1) { font-size: 1.1rem; }
:global(.editor-context-menu .font-size-preview--2) { font-size: 1.2rem; }
:global(.editor-context-menu .font-size-preview--3) { font-size: 1.3rem; }
:global(.editor-context-menu .font-size-preview--4) { font-size: 1.4rem; }
:global(.editor-context-menu .font-size-preview--5) { font-size: 1.5rem; }
:global(.editor-context-menu .color-field) {
  display: flex;
}
:global(.editor-context-menu .color-picker-input) {
  border-bottom-right-radius: 0;
  border-right-width: 0;
  border-top-right-radius: 0;
  height: 2.1rem;
  padding: 0;
  width: 1.9rem;
}
:global(.editor-context-menu .image-background-field .color-picker-input) {
  width: 2.2rem;
}
:global(.editor-context-menu .color-text-input) {
  border-bottom-left-radius: 0;
  border-top-left-radius: 0;
}
:global(.editor-context-menu .insert-actions) {
  display: flex;
  justify-content: flex-end;
  margin: .75rem 0 0;
}
:global(.editor-context-menu .vertical-menu) {
  display: flex !important;
  flex-direction: column;
  min-width: 12rem;
}
:global(.editor-context-menu .vertical-menu > a) {
  align-items: center;
  align-self: stretch;
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  font-weight: 400;
  justify-content: flex-start !important;
  text-align: left;
  text-decoration: none !important;
  width: 100%;
}
:global(.editor-context-menu .table-menu) {
  display: flex !important;
  flex-direction: column;
  gap: .35rem;
  min-width: 10rem;
}
:global(.editor-context-menu .table-menu > label) {
  align-items: center;
  display: flex;
  gap: .35rem;
  justify-content: space-between;
}
:global(.editor-context-menu .table-menu .table-actions) {
  justify-content: flex-end;
  display: flex;
  gap: .35rem;
  margin-top: .35rem;
}
:global(.editor-context-menu .table-menu .table-actions > button) {
  flex: 1;
  min-width: 0;
}
:global(.editor-context-menu .language-menu),
:global(.editor-context-menu .macro-menu) {
  display: flex !important;
  flex-direction: column;
  gap: .35rem;
  min-width: 16rem;
}
:global(.editor-context-menu .language-menu .input),
:global(.editor-context-menu .macro-menu .input) {
  box-sizing: border-box;
  width: 100%;
}
:global(.editor-context-menu .external-sites) {
  font-size: .85rem;
}
:global(.editor-context-menu .external-sites-list) {
  padding: 0 0 0 1.5rem;
}
:global(.editor-context-menu .video-menu ul) {
  margin: .15rem 0 0;
}
:global(.editor-context-menu .image-menu .input[type=color]) {
  min-height: 1.95rem;
  padding: .1rem;
}
:global(.editor-context-menu.theseed-dark-mode-context-menu .insert-menu) {
  background: var(--dark-article-background-color, #1c1d1f);
  color: var(--dark-text-color, var(--text-color, #e0e0e0));
}
.theseed-dark-mode {
  background: var(--dark-article-background-color, var(--article-background-color, #1c1d1f));
  border-color: #5c5c5c;
  color: var(--dark-text-color, var(--text-color, #e0e0e0));
}
.theseed-dark-mode .editor-toolbar,
.theseed-dark-mode .format-toolbar,
.theseed-dark-mode .editor-statusbar {
  background: var(--dark-article-background-color, var(--article-background-color, #2e2e2e));
  border-color: #5c5c5c;
}
.theseed-dark-mode .toolbar-divider { background: #5c5c5c; }
.theseed-dark-mode .editor-statusbar { color: var(--dark-text-color, var(--text-color, #e0e0e0)); }
@media (max-width: 640px) {
  .toolbar-label span:not(.toolbar-icon):not(.toolbar-caret) { display: none; }
  .format-toolbar { overflow-x: auto; }
  .statusbar-info { overflow-x: auto; }
}
.theseed-dark-mode .toolbar-button:hover {
  background: var(--dark-hover-background-color, var(--hover-background-color, #2d2e2f)) !important;
}
:global(.editor-context-menu.theseed-dark-mode-context-menu .heading-preview) {
  background: var(--dark-article-background-color, #2d2e2f);
  color: #aaa;
}
:global(.editor-context-menu.theseed-dark-mode-context-menu .heading-option:hover),
:global(.editor-context-menu.theseed-dark-mode-context-menu .font-size-option:hover) {
  background: var(--dark-hover-background-color, #2d2e2f) !important;
}
</style>
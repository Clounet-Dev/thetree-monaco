<template>
  <div class="statusbar-info">
    <div class="toolbar-divider"/>
    <span>{{text('lineColumn', { line: status.line, column: status.column })}}</span>
    <div class="toolbar-divider"/>
    <span>{{text('characterCount', { count: status.characters })}} <span class="muted" :title="text('characterCountNoSpaces')">({{status.charactersNoSpaces}})</span></span>
    <div class="toolbar-divider"/>
    <span>{{text('lineCount', { count: status.lines })}}</span>
  </div>
</template>
<script>
export default {
  props: {
    status: {
      type: Object,
      required: true
    },
    text: {
      type: Function,
      required: true
    }
  }
}
</script>
<style scoped>
.statusbar-info { align-items: center; display: flex; justify-content: flex-end; min-width: 0; overflow: hidden; }
.statusbar-info > span { white-space: nowrap; }
.toolbar-divider { background: #dfe1e2; height: 15px; margin: 0 .55rem; width: 2px; }
.muted { color: #6c757d; }
.theseed-dark-mode .toolbar-divider { background: #5c5c5c; }
.theseed-dark-mode .muted { color: #888; }
</style>

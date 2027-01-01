/**
 * Client half of the "AI 文件足迹" plugin.
 *
 * Registers:
 *  - `sidebar.panellist`: the sidebar entry (id `ai-generated-files`)
 *  - `main`: the panel rendered in the centre column for that id
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-generated-files',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'dsh-generated-files'
    const PANEL_ID = 'ai-generated-files'
    const API_BASE = '/dsh-generated-files/api'
    const REFRESH_MS = 5000
    const EXPANDED_STORAGE_KEY = 'dsh-generated-files:expanded-groups:v2'

    const DICTS = {
      zh: {
        'entry.label': 'AI 文件足迹',
        'panel.title': 'AI 文件足迹',
        'panel.subtitle': '按对话查看 AI 新建或修改过的文件',
        'panel.back': '返回对话',
        'panel.refresh': '刷新',
        'panel.search.placeholder': '搜索文件名、路径或对话标题…',
        'panel.search.aria': '搜索文件',
        'panel.summary.files': '个文件',
        'panel.summary.convs': '次对话',
        'panel.empty.title': '还没有文件记录',
        'panel.empty.body': '插件启用后，当 DSH 中的 AI 新建或修改文件时，会按对话记录在这里。',
        'panel.empty.note': '只追踪插件启用后的变化，不会追溯之前的对话。',
        'panel.empty.search': '没有找到匹配的文件',
        'panel.empty.searchBody': '换一个关键词试试。',
        'panel.empty.searchClear': '清除搜索',
        'panel.loading': '正在加载…',
        'panel.loadError': '加载失败：',
        'panel.retry': '重试',
        'panel.action.copy': '复制路径',
        'panel.action.copied': '已复制',
        'panel.action.more': '更多…',
        'panel.action.openSidebar': '在侧边栏打开',
        'panel.action.openFloat': '在浮窗中打开',
        'panel.action.reveal': '在文件夹显示',
        'panel.action.defaultApp': '使用默认应用打开',
        'panel.action.saveAs': '另存为…',
        'panel.action.addToChat': '添加到对话',
        'panel.action.forget': '移除记录',
        'panel.action.delete': '删除文件',
        'panel.confirm.title': '确认永久删除这个文件？',
        'panel.confirm.body': '这会从磁盘删除文件，无法恢复。',
        'panel.confirm.bodyModified': 'AI 修改过这个文件，删除会移除整份文件，无法恢复。',
        'panel.confirm.cancel': '取消',
        'panel.confirm.delete': '确认删除',
        'panel.confirm.deleting': '删除中…',
        'panel.badge.created': '新建',
        'panel.badge.modified': '修改',
        'panel.badge.missing': '文件已不存在',
        'panel.badge.outside': '仅记录',
        'panel.time.generated': '生成于',
        'panel.time.updated': '最后修改',
        'panel.time.latest': '最近生成',
        'panel.group.expand': '展开',
        'panel.group.collapse': '收起',
        'panel.group.expandAll': '全部展开',
        'panel.group.collapseAll': '全部收起',
        'panel.group.expandAria': '展开此对话的文件',
        'panel.group.collapseAria': '收起此对话的文件',
        'panel.group.controls': '文件列表展开与收起',
        'panel.group.clear': '清空本对话',
        'panel.group.clearAria': '清空此对话的文件记录',
        'panel.group.clearTitle': '清空这个对话的文件记录？',
        'panel.group.clearBody': '将移除这个对话下的 {count} 条归属记录。只解除本对话与这些文件的关联，不会删除磁盘文件，也不会改动其他对话里的记录。',
        'panel.group.clearHint': '只清空本对话的文件记录，不删除磁盘文件，也不影响其他对话',
        'panel.group.clearConfirm': '仅移除这些记录',
        'panel.group.clearBusy': '移除中…',
        'panel.tool': '工具',
        'panel.untitled': '未命名对话',
        'panel.toast.forgot': '已移除记录（未删除文件）',
        'panel.toast.deleted': '已删除文件',
        'panel.toast.missing': '文件已不存在，记录已清除',
        'panel.toast.groupForgot': '已移除本对话的 {count} 条文件记录（文件保留，其他对话不受影响）',
        'panel.error.prefix': '操作失败：',
        'panel.copyError': '复制失败，请手动选择路径后复制',
        'panel.error.missing': '文件已不存在，无法执行该操作',
        'panel.error.openUnavailable': '当前环境无法打开文件预览',
        'panel.error.sidebarUnavailable': '无法切换到目标对话，请稍后重试',
        'panel.error.desktopUnavailable': '当前环境不支持调用文件管理器或默认应用',
        'panel.error.desktopFailed': '系统未能打开该文件或所在文件夹',
        'panel.error.addChatUnavailable': '目标对话当前无法插入引用，请稍后重试',
        'panel.error.addChatFailed': '未能把文件添加到对话，请重试',
        'panel.error.invalidPath': '文件路径包含无法引用的字符',
        'panel.toast.saved': '已另存为：',
        'panel.toast.downloading': '已开始下载',
        'panel.toast.saveCancelled': '已取消另存为',
        'panel.toast.addedToChat': '已添加到对话输入框',
        'panel.hint.missing': '文件已不存在，无法执行此操作',
        'panel.hint.desktopUnavailable': '当前环境不支持',
        'panel.hint.mentionUnavailable': '路径包含无法引用的字符',
        'panel.hint.downloadFallback': '当前环境将改为下载文件',
        'panel.note': '只记录插件启用后 DSH 中 AI 的写入；不会追溯旧对话。',
        'panel.outsideHint': '工作区外的文件只能移除记录',
      },
      en: {
        'entry.label': 'AI File Trail',
        'panel.title': 'AI File Trail',
        'panel.subtitle': 'Files AI created or modified, grouped by conversation',
        'panel.back': 'Back to conversation',
        'panel.refresh': 'Refresh',
        'panel.search.placeholder': 'Search file names, paths, or conversations…',
        'panel.search.aria': 'Search files',
        'panel.summary.files': 'files',
        'panel.summary.convs': 'conversations',
        'panel.empty.title': 'No file records yet',
        'panel.empty.body': 'After the plugin is enabled, files that AI creates or modifies in DSH are recorded here, grouped by conversation.',
        'panel.empty.note': 'Only changes made after the plugin was enabled are tracked.',
        'panel.empty.search': 'No matching files',
        'panel.empty.searchBody': 'Try a different keyword.',
        'panel.empty.searchClear': 'Clear search',
        'panel.loading': 'Loading…',
        'panel.loadError': 'Failed to load: ',
        'panel.retry': 'Retry',
        'panel.action.copy': 'Copy path',
        'panel.action.copied': 'Copied',
        'panel.action.more': 'More…',
        'panel.action.openSidebar': 'Open in sidebar',
        'panel.action.openFloat': 'Open in floating window',
        'panel.action.reveal': 'Show in folder',
        'panel.action.defaultApp': 'Open with default app',
        'panel.action.saveAs': 'Save as…',
        'panel.action.addToChat': 'Add to chat',
        'panel.action.forget': 'Remove record',
        'panel.action.delete': 'Delete file',
        'panel.confirm.title': 'Permanently delete this file?',
        'panel.confirm.body': 'This deletes the file from disk and cannot be undone.',
        'panel.confirm.bodyModified': 'AI modified this file. Deleting removes the whole file and cannot be undone.',
        'panel.confirm.cancel': 'Cancel',
        'panel.confirm.delete': 'Delete',
        'panel.confirm.deleting': 'Deleting…',
        'panel.badge.created': 'Created',
        'panel.badge.modified': 'Modified',
        'panel.badge.missing': 'File no longer exists',
        'panel.badge.outside': 'Record only',
        'panel.time.generated': 'Created',
        'panel.time.updated': 'Last modified',
        'panel.time.latest': 'Latest',
        'panel.group.expand': 'Expand',
        'panel.group.collapse': 'Collapse',
        'panel.group.expandAll': 'Expand all',
        'panel.group.collapseAll': 'Collapse all',
        'panel.group.expandAria': 'Expand files in this conversation',
        'panel.group.collapseAria': 'Collapse files in this conversation',
        'panel.group.controls': 'Expand and collapse file lists',
        'panel.group.clear': 'Clear conversation',
        'panel.group.clearAria': 'Clear file records in this conversation',
        'panel.group.clearTitle': 'Clear this conversation’s file records?',
        'panel.group.clearBody': 'This removes {count} attribution record(s) from this conversation only. The files on disk and records in every other conversation stay untouched.',
        'panel.group.clearHint': 'Only clears this conversation’s file records; files on disk and other conversations are untouched',
        'panel.group.clearConfirm': 'Remove records only',
        'panel.group.clearBusy': 'Removing…',
        'panel.tool': 'Tool',
        'panel.untitled': 'Untitled conversation',
        'panel.toast.forgot': 'Record removed (file kept)',
        'panel.toast.deleted': 'File deleted',
        'panel.toast.missing': 'File was already gone; record cleared',
        'panel.toast.groupForgot': 'Removed {count} file record(s) from this conversation (files kept; other conversations untouched)',
        'panel.error.prefix': 'Action failed: ',
        'panel.copyError': 'Copy failed. Select the path and copy it manually.',
        'panel.error.missing': 'The file no longer exists.',
        'panel.error.openUnavailable': 'File preview is unavailable in the current environment.',
        'panel.error.sidebarUnavailable': 'Could not switch to the target conversation. Try again shortly.',
        'panel.error.desktopUnavailable': 'The file manager or default application is unavailable here.',
        'panel.error.desktopFailed': 'The system could not open the file or its folder.',
        'panel.error.addChatUnavailable': 'The target conversation cannot accept references right now.',
        'panel.error.addChatFailed': 'Could not add the file to the conversation. Try again.',
        'panel.error.invalidPath': 'The file path contains characters that cannot be referenced.',
        'panel.toast.saved': 'Saved as: ',
        'panel.toast.downloading': 'Download started',
        'panel.toast.saveCancelled': 'Save cancelled',
        'panel.toast.addedToChat': 'Added to the chat composer',
        'panel.hint.missing': 'The file no longer exists',
        'panel.hint.desktopUnavailable': 'Not available in this environment',
        'panel.hint.mentionUnavailable': 'Path cannot be referenced',
        'panel.hint.downloadFallback': 'Falls back to a browser download here',
        'panel.note': 'Only writes by AI in DSH after this plugin was enabled are tracked.',
        'panel.outsideHint': 'Files outside the workspace can only have their record removed',
      },
    }

    const ICON_PATHS = {
      refresh: ['M20 12a8 8 0 1 1-2.4-5.8', 'M20 4v5h-5'],
      back: ['M19 12H5', 'M11 18l-6-6 6-6'],
      copy: ['M9 9h10v11H9z', 'M5 15V4h11'],
      trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v5', 'M14 11v5'],
      close: ['M6 6l12 12', 'M18 6L6 18'],
      search: ['M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z', 'M21 21l-4.3-4.3'],
      folder: ['M3.5 7.2a1.7 1.7 0 0 1 1.7-1.7h4l1.8 2h7.8a1.7 1.7 0 0 1 1.7 1.7v8.1a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7Z'],
      chevron: ['M9 6l6 6-6 6'],
      expandAll: ['M7 4l5 5 5-5', 'M7 12l5 5 5-5'],
      collapseAll: ['M7 20l5-5 5 5', 'M7 12l5-5 5 5'],
      sidebar: ['M4 5h16v14H4z', 'M9 5v14'],
      float: ['M14 4h6v6', 'M20 4l-9 9', 'M10 6H5v13h13v-5'],
      external: ['M14 4h6v6', 'M20 4l-9 9', 'M10 6H5v13h13v-5'],
      download: ['M12 4v11', 'M7 10l5 5 5-5', 'M5 20h14'],
      plus: ['M12 5v14', 'M5 12h14'],
      more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
    }

    const STYLES = `
.gf-root {
  position: relative;
  height: 100%;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2328);
  overflow: hidden;
  font-family: inherit;
}
.gf-frame {
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 980px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
}
.gf-head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 22px 28px 10px;
}
.gf-title-wrap { flex: 1; min-width: 0; }
.gf-title {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.01em;
}
.gf-sub {
  margin: 4px 0 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.gf-head-actions { display: flex; align-items: center; gap: 8px; flex: none; }
.gf-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 28px;
  padding: 4px 9px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.26));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  font-size: 12px;
  line-height: 1.4;
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
}
.gf-btn:hover:not(:disabled) {
  color: var(--dsw-alias-label-primary, #1f2328);
  background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.08));
  border-color: var(--dsw-alias-border-l2, rgba(127,127,127,.42));
}
.gf-btn:disabled { opacity: 0.55; cursor: default; }
.gf-btn:focus-visible, .gf-search-input:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #3b6ef6);
  outline-offset: 2px;
}
.gf-btn.danger { color: var(--dsw-alias-state-error-primary, #d92d20); }
.gf-btn.danger:hover:not(:disabled) {
  border-color: var(--dsw-alias-state-error-primary, #d92d20);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d92d20) 8%, transparent);
  color: var(--dsw-alias-state-error-primary, #d92d20);
}
.gf-btn.danger.solid {
  background: var(--dsw-alias-state-error-primary, #d92d20);
  border-color: transparent;
  color: #ffffff;
}
.gf-btn.danger.solid:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d92d20) 86%, #000000);
  color: #ffffff;
}
.gf-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 28px 12px;
  flex-wrap: wrap;
}
.gf-view-actions { display: flex; align-items: center; gap: 6px; flex: none; }
.gf-search { position: relative; flex: 1; min-width: 220px; display: flex; align-items: center; }
.gf-search-icon {
  position: absolute;
  left: 10px;
  display: flex;
  color: var(--dsw-alias-label-secondary, #6b7280);
  pointer-events: none;
}
.gf-search-input {
  width: 100%;
  height: 34px;
  box-sizing: border-box;
  padding: 0 12px 0 32px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.26));
  border-radius: 9px;
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  color: inherit;
  font: inherit;
  font-size: 13px;
  outline: none;
}
.gf-search-input::placeholder { color: var(--dsw-alias-label-secondary, #6b7280); opacity: 0.85; }
.gf-search-input:focus {
  border-color: var(--dsw-alias-brand-primary, #3b6ef6);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary, #3b6ef6) 16%, transparent);
}
.gf-summary {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, #6b7280);
  white-space: nowrap;
}
.gf-summary b { color: var(--dsw-alias-label-primary, #1f2328); font-weight: 600; }
.gf-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 0 28px 26px; }
.gf-session {
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.22));
  border-radius: 12px;
  overflow: visible;
  margin-bottom: 12px;
}
.gf-session-header {
  width: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px 0 0;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.18));
  background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06));
  transition: background 120ms ease;
  border-radius: 11px 11px 0 0;
}
.gf-session-header:hover {
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06)) 68%, var(--dsw-alias-bg-layer-1, #ffffff));
}
.gf-session-head {
  flex: 1;
  min-width: 0;
  box-sizing: border-box;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 6px 10px 14px;
  appearance: none;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font: inherit;
  text-align: left;
  cursor: pointer;
  border-radius: 11px;
}
.gf-session-head:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary, #3b6ef6);
  outline-offset: -3px;
}
.gf-session.collapsed .gf-session-header { border-bottom-color: transparent; border-radius: 11px; }
.gf-group-clear { flex: none; min-height: 26px; padding: 3px 8px; font-size: 11.5px; }
.gf-group-confirm { margin: 10px 12px; }
.gf-chevron {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--dsw-alias-label-secondary, #6b7280);
  transition: transform 150ms ease;
}
.gf-session.expanded .gf-chevron { transform: rotate(90deg); }
@media (prefers-reduced-motion: reduce) {
  .gf-session-header, .gf-chevron { transition: none; }
}
.gf-session-title {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, #1f2328);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gf-count {
  flex: none;
  font-size: 11.5px;
  line-height: 1.5;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-base, #ffffff);
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.22));
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.gf-session-time { flex: none; font-size: 11.5px; color: var(--dsw-alias-label-secondary, #6b7280); }
.gf-toggle-hint { flex: none; font-size: 11.5px; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap; }
.gf-mini {
  flex: none;
  font-size: 11px;
  line-height: 1.5;
  padding: 0 6px;
  border-radius: 999px;
  white-space: nowrap;
}
.gf-mini.created { color: var(--dsw-alias-state-success-primary, #15803d); background: rgba(21,128,61,.10); }
.gf-mini.modified { color: var(--dsw-alias-brand-primary, #3b6ef6); background: rgba(59,110,246,.10); }
.gf-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 10px 12px;
  padding: 12px 14px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.14));
}
.gf-rows > .gf-row:first-child { border-top: none; }
.gf-row:hover { background: color-mix(in srgb, var(--dsw-alias-bg-layer-2, rgba(127,127,127,.06)) 65%, transparent); }
.gf-row-main { flex: 1; min-width: 240px; display: flex; flex-direction: column; gap: 4px; }
.gf-row-name-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.gf-glyph {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 26px;
  padding: 0 5px;
  box-sizing: border-box;
  border-radius: 7px;
  background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.08));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1;
}
.gf-glyph[data-kind='doc'] { color: #2f6fd6; background: rgba(47,111,214,.10); border-color: rgba(47,111,214,.28); }
.gf-glyph[data-kind='img'] { color: #c2410c; background: rgba(234,88,12,.10); border-color: rgba(234,88,12,.28); }
.gf-glyph[data-kind='code'] { color: #7c3aed; background: rgba(124,58,237,.10); border-color: rgba(124,58,237,.28); }
.gf-glyph[data-kind='pdf'] { color: #dc2626; background: rgba(220,38,38,.10); border-color: rgba(220,38,38,.28); }
.gf-glyph[data-kind='sheet'] { color: #15803d; background: rgba(21,128,61,.10); border-color: rgba(21,128,61,.28); }
.gf-glyph[data-kind='slide'] { color: #b45309; background: rgba(180,83,9,.10); border-color: rgba(180,83,9,.28); }
.gf-file-name {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.45;
  color: inherit;
  overflow-wrap: anywhere;
}
.gf-badge {
  flex: none;
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  line-height: 1.35;
  padding: 1px 7px;
  border-radius: 999px;
  border: 1px solid transparent;
  white-space: nowrap;
}
.gf-badge.created { color: var(--dsw-alias-state-success-primary, #15803d); background: rgba(21,128,61,.12); }
.gf-badge.modified { color: var(--dsw-alias-brand-primary, #3b6ef6); background: rgba(59,110,246,.12); }
.gf-badge.muted {
  color: var(--dsw-alias-label-secondary, #6b7280);
  background: transparent;
  border-color: var(--dsw-alias-border-l1, rgba(127,127,127,.3));
}
.gf-path {
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary, #6b7280);
  overflow-wrap: anywhere;
  word-break: break-word;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.gf-meta {
  display: flex;
  align-items: center;
  gap: 4px 12px;
  flex-wrap: wrap;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary, #6b7280);
}
.gf-tool {
  padding: 0 6px;
  border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.08));
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gf-actions {
  flex: 1 1 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-start;
  padding-top: 8px;
  margin-top: 2px;
  border-top: 1px dashed var(--dsw-alias-border-l1, rgba(127,127,127,.14));
}
.gf-more-wrap { position: relative; display: inline-flex; }
.gf-more-menu {
  position: fixed;
  z-index: 80;
  min-width: 204px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.32));
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  box-shadow: 0 12px 30px rgba(0,0,0,.18);
  overflow-y: auto;
}
.gf-more-item {
  appearance: none;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 32px;
  padding: 6px 9px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-primary, #1f2328);
  font: inherit;
  font-size: 12.5px;
  line-height: 1.4;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.gf-more-item:hover:not(:disabled) {
  background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.09));
}
.gf-more-item:disabled { opacity: 0.5; cursor: default; }
.gf-more-item:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #3b6ef6); outline-offset: 1px; }
.gf-more-sep { height: 1px; margin: 4px 2px; background: var(--dsw-alias-border-l1, rgba(127,127,127,.18)); }
.gf-confirm {
  flex-basis: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 12px;
  border-radius: 9px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary, #d92d20) 40%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #d92d20) 7%, transparent);
}
.gf-confirm-text { flex: 1; min-width: 200px; }
.gf-confirm-title { font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-state-error-primary, #d92d20); }
.gf-confirm-body { margin-top: 2px; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary, #6b7280); }
.gf-confirm-actions { display: flex; gap: 6px; flex: none; }
.gf-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 60px 24px 40px;
  gap: 8px;
}
.gf-empty-icon {
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.08));
  color: var(--dsw-alias-label-secondary, #6b7280);
  margin-bottom: 4px;
}
.gf-empty-title { margin: 0; font-size: 14px; font-weight: 600; }
.gf-empty-body { margin: 0; max-width: 430px; font-size: 12.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary, #6b7280); }
.gf-empty-note { margin-top: 6px; font-size: 11.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary, #6b7280); opacity: 0.85; }
.gf-loading { padding: 56px 24px; text-align: center; color: var(--dsw-alias-label-secondary, #6b7280); font-size: 12.5px; }
.gf-error {
  margin: 0 28px 12px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  border-radius: 9px;
  font-size: 12px;
  background: rgba(217,45,32,.08);
  border: 1px solid rgba(217,45,32,.3);
  color: var(--dsw-alias-label-primary, #1f2328);
}
.gf-error-text { flex: 1; min-width: 200px; overflow-wrap: anywhere; }
.gf-foot-note {
  margin: 14px 2px 0;
  font-size: 11.5px;
  line-height: 1.6;
  color: var(--dsw-alias-label-secondary, #6b7280);
  opacity: 0.9;
}
.gf-toast {
  position: absolute;
  left: 50%;
  bottom: 22px;
  transform: translateX(-50%);
  padding: 8px 14px;
  border-radius: 9px;
  font-size: 12px;
  line-height: 1.5;
  color: #ffffff;
  background: rgba(28,33,42,.92);
  border: 1px solid rgba(255,255,255,.12);
  box-shadow: 0 6px 20px rgba(0,0,0,.18);
  max-width: 80%;
  text-align: center;
  z-index: 5;
  pointer-events: none;
}
.gf-toast.error { background: var(--dsw-alias-state-error-primary, #d92d20); }
@media (max-width: 720px) {
  .gf-head { padding: 16px 16px 8px; flex-wrap: wrap; }
  .gf-toolbar { padding: 4px 16px 10px; }
  .gf-scroll { padding: 0 16px 20px; }
  .gf-error { margin: 0 16px 10px; }
  .gf-actions { width: 100%; justify-content: flex-start; }
  .gf-session-time { display: none; }
}
`

    function Icon({ name, size = 14 }) {
      const paths = ICON_PATHS[name] || []
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: size,
          height: size,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          style: { display: 'block', flex: 'none' },
        },
        paths.map((d, index) => h('path', { key: index, d })),
      )
    }

    function fileGlyph(name) {
      const raw = String(name || '')
      const dot = raw.lastIndexOf('.')
      const ext = dot > 0 ? raw.slice(dot + 1).toLowerCase() : ''
      if (['md', 'txt', 'doc', 'docx', 'rtf', 'log', 'ini', 'cfg', 'conf', 'yml', 'yaml', 'xml', 'toml'].includes(ext)) {
        return { label: ext.length > 4 ? ext.slice(0, 4).toUpperCase() : ext.toUpperCase(), kind: 'doc' }
      }
      if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'ico', 'tif', 'tiff'].includes(ext)) {
        return { label: ext === 'jpeg' ? 'JPG' : ext.toUpperCase(), kind: 'img' }
      }
      if (['py', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'json', 'html', 'htm', 'css', 'scss', 'ps1', 'sh', 'bat', 'cmd', 'java', 'c', 'cpp', 'h', 'hpp', 'cs', 'rs', 'go', 'rb', 'php', 'sql', 'vue', 'svelte'].includes(ext)) {
        return { label: ext.toUpperCase().slice(0, 4), kind: 'code' }
      }
      if (ext === 'pdf') return { label: 'PDF', kind: 'pdf' }
      if (['xls', 'xlsx', 'csv', 'tsv', 'ods'].includes(ext)) return { label: ext.toUpperCase().slice(0, 4), kind: 'sheet' }
      if (['ppt', 'pptx', 'odp'].includes(ext)) return { label: 'PPT', kind: 'slide' }
      if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz'].includes(ext)) return { label: 'ZIP', kind: 'file' }
      if (!ext) return { label: 'FILE', kind: 'file' }
      return { label: ext.slice(0, 4).toUpperCase(), kind: 'file' }
    }

    function FileGlyph({ name }) {
      const info = fileGlyph(name)
      return h('span', { className: 'gf-glyph', 'data-kind': info.kind, 'aria-hidden': true }, info.label)
    }

    function useLocaleRevision(locale) {
      const [revision, setRevision] = React.useState(() => locale.getLocale().revision)
      React.useEffect(
        () => locale.subscribe(() => setRevision(locale.getLocale().revision)),
        [locale],
      )
      return revision
    }

    function formatTime(ms, localeId) {
      if (!Number.isFinite(ms)) return ''
      try {
        return new Intl.DateTimeFormat(localeId || 'zh-CN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date(ms))
      } catch {
        try {
          return new Date(ms).toLocaleString()
        } catch {
          return String(ms)
        }
      }
    }

    function hasOwnKey(object, key) {
      return Object.prototype.hasOwnProperty.call(object, key)
    }

    function loadExpandedMap() {
      try {
        const raw = window.localStorage.getItem(EXPANDED_STORAGE_KEY)
        if (!raw) return {}
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
        const result = {}
        for (const [key, value] of Object.entries(parsed)) {
          if (typeof value === 'boolean') result[key] = value
        }
        return result
      } catch {
        return {}
      }
    }

    function createSidebarIcon() {
      return function SidebarIcon(props) {
        const size = typeof props.size === 'number' && props.size > 0 ? props.size : 18
        return h(
          'svg',
          {
            viewBox: '0 0 24 24',
            width: size,
            height: size,
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: props.active ? 1.9 : 1.6,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
            'aria-hidden': true,
            style: { display: 'block', pointerEvents: 'none' },
          },
          h('path', { d: 'M3.5 7.2a1.7 1.7 0 0 1 1.7-1.7h4l1.8 2h7.8a1.7 1.7 0 0 1 1.7 1.7v8.1a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7Z' }),
          h('path', { d: 'M12 10.6l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9Z' }),
        )
      }
    }

    function createPanel(ctx, locale) {
      function usePanelTranslate() {
        useLocaleRevision(locale)
        return locale.bind(NS)
      }

      function goToConversation() {
        const layout = getService('layout')
        if (layout && typeof layout.selectPanel === 'function') layout.selectPanel('conversation')
      }

      function getService(name) {
        try {
          return ctx.get(name)
        } catch {
          return undefined
        }
      }

      function encodeAddressSegment(segment) {
        return encodeURIComponent(segment).replace(/%3A/gi, ':')
      }

      function sessionFileAddress(sessionId, filePath) {
        const normalized = String(filePath).replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')
        return `dsh-resource://file/session/${encodeAddressSegment(String(sessionId))}/${normalized.split('/').map(encodeAddressSegment).join('/')}`
      }

      function formatFileMention(filePath) {
        if (!filePath || /[\u0000-\u001f\u007f-\u009f"]/u.test(filePath)) return undefined
        return /\s/u.test(filePath) ? `@"${filePath}"` : `@${filePath}`
      }

      function workspaceTitleOf(filePath) {
        const trimmed = String(filePath).replace(/[\\/]+$/, '')
        const parts = trimmed.split(/[\\/]/)
        return parts[parts.length - 1] || String(filePath)
      }

      function waitFor(predicate, timeoutMs) {
        return new Promise((resolve) => {
          const started = Date.now()
          const tick = () => {
            let value
            try {
              value = predicate()
            } catch {
              value = undefined
            }
            if (value) {
              resolve(value)
              return
            }
            if (Date.now() - started >= timeoutMs) {
              resolve(undefined)
              return
            }
            window.setTimeout(tick, 100)
          }
          tick()
        })
      }

      return function Panel() {
        const t = usePanelTranslate()
        const localeSnap = locale.getLocale ? locale.getLocale() : {}
        const localeId = typeof localeSnap?.locale === 'string' && localeSnap.locale
          ? localeSnap.locale
          : 'zh-CN'

        const [data, setData] = React.useState({ records: [], sessions: [] })
        const [loaded, setLoaded] = React.useState(false)
        const [loading, setLoading] = React.useState(true)
        const [refreshing, setRefreshing] = React.useState(false)
        const [loadError, setLoadError] = React.useState('')
        const [query, setQuery] = React.useState('')
        const [busyId, setBusyId] = React.useState('')
        const [confirmId, setConfirmId] = React.useState('')
        const [busyGroupId, setBusyGroupId] = React.useState('')
        const [confirmGroupId, setConfirmGroupId] = React.useState('')
        const [menuId, setMenuId] = React.useState('')
        const [menuPos, setMenuPos] = React.useState(null)
        const [copiedId, setCopiedId] = React.useState('')
        const [toast, setToast] = React.useState(null)
        const [expandedMap, setExpandedMap] = React.useState(loadExpandedMap)
        const [searchCollapsed, setSearchCollapsed] = React.useState(() => new Set())
        const [desktopAvailable, setDesktopAvailable] = React.useState(() => {
          const remote = getService('remote')
          return Boolean(remote && remote.desktopFiles && typeof remote.desktopFiles.open === 'function')
        })

        const aliveRef = React.useRef(true)
        const loadedRef = React.useRef(false)
        const inFlightRef = React.useRef(false)

        React.useEffect(() => {
          if (!menuId) return undefined
          const closeMenu = () => {
            setMenuId('')
            setMenuPos(null)
          }
          const onPointerDown = (event) => {
            const target = event.target
            if (target && typeof target.closest === 'function' && (target.closest('.gf-more-wrap') || target.closest('.gf-more-menu'))) return
            closeMenu()
          }
          const onKeyDown = (event) => {
            if (event.key === 'Escape') closeMenu()
          }
          const onScroll = (event) => {
            const target = event.target
            if (target && typeof target.closest === 'function' && target.closest('.gf-more-menu')) return
            closeMenu()
          }
          document.addEventListener('mousedown', onPointerDown)
          document.addEventListener('keydown', onKeyDown)
          window.addEventListener('resize', closeMenu)
          window.addEventListener('scroll', onScroll, true)
          return () => {
            document.removeEventListener('mousedown', onPointerDown)
            document.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('resize', closeMenu)
            window.removeEventListener('scroll', onScroll, true)
          }
        }, [menuId])

        const loadList = React.useCallback(async (manual) => {
          if (inFlightRef.current) return
          inFlightRef.current = true
          if (manual || !loadedRef.current) setLoading(true)
          else setRefreshing(true)
          try {
            const response = await fetch(`${API_BASE}/list`, {
              method: 'GET',
              cache: 'no-store',
              credentials: 'same-origin',
              headers: { accept: 'application/json' },
            })
            let payload = null
            try {
              payload = await response.json()
            } catch {
              payload = null
            }
            if (!response.ok) {
              throw new Error(payload?.message || payload?.error || `HTTP ${response.status}`)
            }
            if (!payload || !Array.isArray(payload.records)) {
              throw new Error('Unexpected response')
            }
            if (!aliveRef.current) return
            setData({
              records: payload.records,
              sessions: Array.isArray(payload.sessions) ? payload.sessions : [],
            })
            loadedRef.current = true
            setLoaded(true)
            setLoadError('')
          } catch (error) {
            if (aliveRef.current) setLoadError(error?.message || String(error))
          } finally {
            inFlightRef.current = false
            if (aliveRef.current) {
              setLoading(false)
              setRefreshing(false)
            }
          }
        }, [])

        React.useEffect(() => {
          aliveRef.current = true
          loadList(true)
          const timer = window.setInterval(() => {
            if (aliveRef.current && document.visibilityState !== 'hidden') loadList(false)
          }, REFRESH_MS)
          const onVisible = () => {
            if (aliveRef.current && document.visibilityState === 'visible') loadList(false)
          }
          document.addEventListener('visibilitychange', onVisible)
          return () => {
            aliveRef.current = false
            window.clearInterval(timer)
            document.removeEventListener('visibilitychange', onVisible)
          }
        }, [loadList])

        React.useEffect(() => {
          let cancelled = false
          const remote = getService('remote')
          const desktopFiles = remote && remote.desktopFiles
          if (!desktopFiles || typeof desktopFiles.open !== 'function') {
            setDesktopAvailable(false)
            return undefined
          }
          if (typeof desktopFiles.canOpen === 'function') {
            desktopFiles.canOpen().then((result) => {
              if (!cancelled) setDesktopAvailable(Boolean(result && result.ok === true && result.value === true))
            }).catch(() => {
              if (!cancelled) setDesktopAvailable(false)
            })
          }
          return () => { cancelled = true }
        }, [])

        React.useEffect(() => {
          if (!toast) return undefined
          const timer = window.setTimeout(() => setToast(null), 3600)
          return () => window.clearTimeout(timer)
        }, [toast])

        React.useEffect(() => {
          if (!copiedId) return undefined
          const timer = window.setTimeout(() => setCopiedId(''), 1800)
          return () => window.clearTimeout(timer)
        }, [copiedId])

        React.useEffect(() => {
          try {
            window.localStorage.setItem(EXPANDED_STORAGE_KEY, JSON.stringify(expandedMap))
          } catch {
            /* The panel still works when browser storage is unavailable. */
          }
        }, [expandedMap])

        React.useEffect(() => {
          setSearchCollapsed(new Set())
        }, [query])

        function showToast(kind, text) {
          setToast({ kind, text, key: Date.now() })
        }

        async function callApi(endpoint, payload) {
          const response = await fetch(`${API_BASE}/${endpoint}`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify(payload),
          })
          let result = null
          try {
            result = await response.json()
          } catch {
            result = null
          }
          if (!response.ok) {
            throw new Error(result?.message || result?.error || `HTTP ${response.status}`)
          }
          return result || {}
        }

        async function copyPath(record) {
          try {
            if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
              throw new Error('Clipboard unavailable')
            }
            await navigator.clipboard.writeText(record.filePath)
            setCopiedId(record.id)
          } catch {
            showToast('error', t('panel.copyError'))
          }
        }

        async function forgetRecord(record) {
          if (busyId || busyGroupId) return
          setBusyId(record.id)
          try {
            await callApi('forget', { id: record.id })
            setConfirmId('')
            showToast('ok', t('panel.toast.forgot'))
            inFlightRef.current = false
            await loadList(false)
          } catch (error) {
            showToast('error', `${t('panel.error.prefix')}${error?.message || String(error)}`)
          } finally {
            if (aliveRef.current) setBusyId('')
          }
        }

        async function deleteFile(record) {
          if (busyId || busyGroupId) return
          setBusyId(record.id)
          try {
            const result = await callApi('delete-file', { id: record.id, confirm: true })
            setConfirmId('')
            showToast('ok', result.fileMissing ? t('panel.toast.missing') : t('panel.toast.deleted'))
            inFlightRef.current = false
            await loadList(false)
          } catch (error) {
            showToast('error', `${t('panel.error.prefix')}${error?.message || String(error)}`)
          } finally {
            if (aliveRef.current) setBusyId('')
          }
        }

        async function clearGroup(group) {
          if (busyId || busyGroupId) return
          setBusyGroupId(group.id)
          try {
            const result = await callApi('forget-group', { sessionId: group.id, confirm: true })
            setConfirmGroupId('')
            showToast('ok', t('panel.toast.groupForgot').replace('{count}', String(result.removedCount ?? group.total ?? group.rows.length)))
            inFlightRef.current = false
            await loadList(false)
          } catch (error) {
            showToast('error', `${t('panel.error.prefix')}${error?.message || String(error)}`)
          } finally {
            if (aliveRef.current) setBusyGroupId('')
          }
        }

        async function runAction(record, work) {
          if (busyId || busyGroupId) return
          setBusyId(record.id)
          try {
            await work(record)
          } catch (error) {
            showToast('error', `${t('panel.error.prefix')}${error?.message || String(error)}`)
          } finally {
            if (aliveRef.current) setBusyId('')
          }
        }

        async function openInDestination(record, destination) {
          if (!record.exists) throw new Error(t('panel.error.missing'))
          const uiWorkspace = getService('uiWorkspace')
          const sidebarRight = getService('sidebarRight')
          if (!uiWorkspace || typeof uiWorkspace.openSession !== 'function'
            || !sidebarRight || typeof sidebarRight.openResourceIn !== 'function') {
            throw new Error(t('panel.error.openUnavailable'))
          }
          uiWorkspace.openSession(record.sessionId)
          const mounted = await waitFor(() => {
            const current = sidebarRight.mounted && typeof sidebarRight.mounted.getSnapshot === 'function'
              ? sidebarRight.mounted.getSnapshot()
              : sidebarRight.mounted
            return current === record.sessionId ? current : undefined
          }, 5000)
          if (!mounted) throw new Error(t('panel.error.sidebarUnavailable'))
          sidebarRight.openResourceIn(
            record.sessionId,
            sessionFileAddress(record.sessionId, record.filePath),
            { destination },
          )
        }

        async function openOnDesktop(record, reveal) {
          if (!record.exists) throw new Error(t('panel.error.missing'))
          const remote = getService('remote')
          const desktopFiles = remote && remote.desktopFiles
          if (!desktopFiles || typeof desktopFiles.open !== 'function') {
            throw new Error(t('panel.error.desktopUnavailable'))
          }
          let result
          try {
            result = await desktopFiles.open(reveal ? { path: record.filePath, action: 'reveal' } : { path: record.filePath })
          } catch {
            throw new Error(t('panel.error.desktopFailed'))
          }
          if (!result || result.ok !== true) throw new Error(t('panel.error.desktopFailed'))
        }

        async function saveRecordAs(record) {
          if (!record.exists) throw new Error(t('panel.error.missing'))
          const rawUrl = `${API_BASE}/raw?id=${encodeURIComponent(record.id)}`
          const source = {
            url: rawUrl,
            name: record.fileName,
            read: async (signal) => {
              const response = await fetch(rawUrl, { signal, credentials: 'same-origin', cache: 'no-store' })
              if (!response.ok) {
                if (response.status === 404) throw new Error(t('panel.error.missing'))
                throw new Error(`HTTP ${response.status}`)
              }
              return response.blob()
            },
          }
          const fileActions = getService('fileActions')
          if (fileActions && typeof fileActions.save === 'function') {
            const mode = fileActions.canSaveAs ? 'saveAs' : 'download'
            const result = await fileActions.save(source, mode)
            if (result && result.status === 'saved') showToast('ok', `${t('panel.toast.saved')}${result.path}`)
            else if (result && result.status === 'requested') showToast('ok', t('panel.toast.downloading'))
            else if (result && result.status === 'cancelled') showToast('ok', t('panel.toast.saveCancelled'))
            return
          }
          const anchor = document.createElement('a')
          anchor.href = rawUrl
          anchor.download = record.fileName || 'file'
          anchor.rel = 'noopener'
          document.body.append(anchor)
          anchor.click()
          anchor.remove()
          showToast('ok', t('panel.toast.downloading'))
        }

        async function addToChat(record) {
          if (!record.exists) throw new Error(t('panel.error.missing'))
          const mention = formatFileMention(record.filePath)
          if (!mention) throw new Error(t('panel.error.invalidPath'))
          const uiWorkspace = getService('uiWorkspace')
          const sessions = getService('sessions')
          const conversation = getService('conversation')
          if (!uiWorkspace || typeof uiWorkspace.openSession !== 'function'
            || !sessions || typeof sessions.binding !== 'function'
            || !conversation || !conversation.input || typeof conversation.input.for !== 'function') {
            throw new Error(t('panel.error.addChatUnavailable'))
          }
          uiWorkspace.openSession(record.sessionId)
          const ready = await waitFor(() => {
            const binding = sessions.binding(record.sessionId)
            if (!binding) return undefined
            const input = conversation.input.for(binding.ctx)
            if (!input || typeof input.canInsertReferences !== 'function' || !input.canInsertReferences()) return undefined
            return { binding, input }
          }, 5000)
          if (!ready) throw new Error(t('panel.error.addChatUnavailable'))
          if (sessions.binding(record.sessionId) !== ready.binding || !ready.input.canInsertReferences()) {
            throw new Error(t('panel.error.addChatUnavailable'))
          }
          const inserted = ready.input.addReferences([{
            source: 'reference',
            ref: mention,
            label: workspaceTitleOf(record.filePath),
            appearance: 'file',
            clipboardText: mention,
          }])
          if (!inserted) throw new Error(t('panel.error.addChatFailed'))
          ready.input.focus()
          showToast('ok', t('panel.toast.addedToChat'))
        }

        const sessionTitles = React.useMemo(() => {
          const map = new Map()
          for (const session of data.sessions) map.set(session.id, session.title)
          return map
        }, [data.sessions])

        function titleFor(sessionId) {
          const raw = sessionTitles.get(sessionId)
          if (typeof raw === 'string' && raw.trim()) return raw.trim()
          return `${t('panel.untitled')} · ${String(sessionId || '').slice(0, 8)}`
        }

        const q = query.trim().toLowerCase()
        const bySession = new Map()
        for (const record of data.records) {
          const key = record.sessionId || 'unknown'
          if (!bySession.has(key)) bySession.set(key, [])
          bySession.get(key).push(record)
        }
        const sessionOrder = []
        for (const session of data.sessions) {
          if (bySession.has(session.id) && !sessionOrder.includes(session.id)) sessionOrder.push(session.id)
        }
        for (const id of bySession.keys()) {
          if (!sessionOrder.includes(id)) sessionOrder.push(id)
        }
        const groups = []
        for (const id of sessionOrder) {
          const allRecords = bySession.get(id) || []
          const title = titleFor(id)
          const titleMatches = !q || title.toLowerCase().includes(q)
          let rows = allRecords
          if (q && !titleMatches) {
            rows = allRecords.filter((record) => [record.fileName, record.filePath, record.relativePath, record.tool]
              .filter((value) => typeof value === 'string' && value)
              .some((value) => value.toLowerCase().includes(q)))
          }
          if (rows.length === 0) continue
          rows = [...rows].sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0))
          groups.push({ id, title, rows, total: allRecords.length })
        }

        const totalFiles = data.records.length
        const totalConvs = data.sessions.length

        const visibleIds = groups.map((group) => group.id)

        function isGroupExpanded(id) {
          if (q) return !searchCollapsed.has(id)
          if (hasOwnKey(expandedMap, id)) return expandedMap[id] === true
          return false
        }

        const allExpanded = groups.length > 0 && groups.every((group) => isGroupExpanded(group.id))
        const allCollapsed = groups.length > 0 && groups.every((group) => !isGroupExpanded(group.id))

        function toggleGroup(id) {
          if (q) {
            setSearchCollapsed((previous) => {
              const next = new Set(previous)
              if (next.has(id)) next.delete(id)
              else next.add(id)
              return next
            })
            return
          }
          setExpandedMap((previous) => {
            const current = hasOwnKey(previous, id) ? previous[id] === true : false
            return { ...previous, [id]: !current }
          })
        }

        function setAllGroups(expanded) {
          if (q) {
            setSearchCollapsed(expanded ? new Set() : new Set(visibleIds))
            return
          }
          setExpandedMap((previous) => {
            const next = { ...previous }
            for (const id of visibleIds) next[id] = expanded
            return next
          })
        }

        function renderEmpty(title, body, extra) {
          return h(
            'div',
            { className: 'gf-empty' },
            h('div', { className: 'gf-empty-icon' }, h(Icon, { name: 'folder', size: 26 })),
            h('h2', { className: 'gf-empty-title' }, title),
            h('p', { className: 'gf-empty-body' }, body),
            extra || null,
          )
        }

        function renderRow(record, groupBusy = false) {
          const created = record.action === 'created'
          const canDelete = Boolean(record.inWorkspace && record.exists)
          const confirming = confirmId === record.id
          const busy = busyId === record.id
          const exists = record.exists === true
          const inWorkspace = record.inWorkspace === true
          const usable = exists && inWorkspace
          const mention = formatFileMention(record.filePath)
          const fileActions = getService('fileActions')
          const nativeSaveAs = Boolean(fileActions && fileActions.canSaveAs === true)
          const locked = busy || confirming || groupBusy
          const menuOpen = menuId === record.id
          const moreItem = (key, icon, label, disabled, hint, work) => h(
            'button',
            {
              key,
              type: 'button',
              role: 'menuitem',
              className: 'gf-more-item',
              disabled: locked || disabled,
              title: hint || label,
              onClick: () => {
                setMenuId('')
                setMenuPos(null)
                runAction(record, work)
              },
            },
            h(Icon, { name: icon, size: 14 }),
            h('span', null, label),
          )
          const displayPath = record.inWorkspace && record.relativePath ? record.relativePath : record.filePath
          const isMissing = !record.exists
          return h(
            'div',
            { key: record.id, className: 'gf-row' },
            h(
              'div',
              { className: 'gf-row-main' },
              h(
                'div',
                { className: 'gf-row-name-line' },
                h(FileGlyph, { name: record.fileName }),
                h('span', { className: 'gf-file-name', title: record.fileName }, record.fileName),
                h('span', { className: created ? 'gf-badge created' : 'gf-badge modified' }, created ? t('panel.badge.created') : t('panel.badge.modified')),
                isMissing ? h('span', { className: 'gf-badge muted' }, t('panel.badge.missing')) : null,
                !record.inWorkspace
                  ? h('span', { className: 'gf-badge muted', title: t('panel.outsideHint') }, t('panel.badge.outside'))
                  : null,
              ),
              h('div', { className: 'gf-path', title: record.filePath, dir: 'ltr' }, displayPath),
              h(
                'div',
                { className: 'gf-meta' },
                h('span', { className: 'gf-meta-item' }, `${t('panel.time.generated')} ${formatTime(record.firstAt, localeId)}`),
                record.lastAt && record.lastAt !== record.firstAt
                  ? h('span', { className: 'gf-meta-item' }, `${t('panel.time.updated')} ${formatTime(record.lastAt, localeId)}`)
                  : null,
                record.tool
                  ? h('span', { className: 'gf-meta-item gf-tool', title: record.tool }, `${t('panel.tool')} ${record.tool}`)
                  : null,
              ),
            ),
            h(
              'div',
              { className: 'gf-actions' },
              usable
                ? h(
                  'div',
                  { key: 'more', className: 'gf-more-wrap' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'gf-btn',
                      disabled: locked,
                      'aria-haspopup': 'menu',
                      'aria-expanded': menuOpen,
                      title: t('panel.action.more'),
                      onClick: (event) => {
                        if (menuOpen) {
                          setMenuId('')
                          setMenuPos(null)
                          return
                        }
                        const rect = event.currentTarget.getBoundingClientRect()
                        const spaceBelow = window.innerHeight - rect.bottom
                        const up = spaceBelow < 300 && rect.top > spaceBelow
                        const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - 220))
                        setMenuPos(up
                          ? { left, up: true, bottom: window.innerHeight - rect.top + 6, maxHeight: Math.max(120, rect.top - 16) }
                          : { left, up: false, top: rect.bottom + 6, maxHeight: Math.max(120, window.innerHeight - rect.bottom - 16) })
                        setMenuId(record.id)
                      },
                    },
                    h(Icon, { name: 'more', size: 13 }),
                    h('span', null, t('panel.action.more')),
                    h(Icon, { name: 'chevron', size: 11 }),
                  ),
                  menuOpen
                    ? h(
                      'div',
                      {
                        className: 'gf-more-menu',
                        role: 'menu',
                        'aria-label': t('panel.action.more'),
                        style: menuPos
                          ? {
                            left: menuPos.left,
                            ...(menuPos.up ? { bottom: menuPos.bottom } : { top: menuPos.top }),
                            maxHeight: menuPos.maxHeight,
                          }
                          : undefined,
                      },
                      moreItem('open-sidebar', 'sidebar', t('panel.action.openSidebar'), false, t('panel.action.openSidebar'), (r) => openInDestination(r, 'sidebar')),
                      moreItem('open-float', 'float', t('panel.action.openFloat'), false, t('panel.action.openFloat'), (r) => openInDestination(r, 'float')),
                      h('div', { key: 'sep-1', className: 'gf-more-sep', role: 'separator' }),
                      moreItem('reveal', 'folder', t('panel.action.reveal'), !desktopAvailable, desktopAvailable ? t('panel.action.reveal') : t('panel.hint.desktopUnavailable'), (r) => openOnDesktop(r, true)),
                      moreItem('default-app', 'external', t('panel.action.defaultApp'), !desktopAvailable, desktopAvailable ? t('panel.action.defaultApp') : t('panel.hint.desktopUnavailable'), (r) => openOnDesktop(r, false)),
                      h('div', { key: 'sep-2', className: 'gf-more-sep', role: 'separator' }),
                      moreItem('save-as', 'download', t('panel.action.saveAs'), false, nativeSaveAs ? t('panel.action.saveAs') : t('panel.hint.downloadFallback'), (r) => saveRecordAs(r)),
                      moreItem('add-chat', 'plus', t('panel.action.addToChat'), !mention, mention ? t('panel.action.addToChat') : t('panel.hint.mentionUnavailable'), (r) => addToChat(r)),
                    )
                    : null,
                )
                : null,
              usable
                ? h(
                  'button',
                  {
                    key: 'copy',
                    type: 'button',
                    className: 'gf-btn',
                    disabled: locked,
                    title: record.filePath,
                    onClick: () => { copyPath(record) },
                  },
                  h(Icon, { name: 'copy', size: 13 }),
                  h('span', null, copiedId === record.id ? t('panel.action.copied') : t('panel.action.copy')),
                )
                : null,
              h(
                'button',
                {
                  type: 'button',
                  className: 'gf-btn',
                    disabled: locked,
                  title: t('panel.action.forget'),
                  onClick: () => { forgetRecord(record) },
                },
                h(Icon, { name: 'close', size: 13 }),
                h('span', null, t('panel.action.forget')),
              ),
              canDelete && !confirming
                ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'gf-btn danger',
                    disabled: busy || groupBusy,
                    title: t('panel.action.delete'),
                    onClick: () => {
                      setConfirmId(record.id)
                      setConfirmGroupId('')
                      setMenuId('')
                      setMenuPos(null)
                    },
                  },
                  h(Icon, { name: 'trash', size: 13 }),
                  h('span', null, t('panel.action.delete')),
                )
                : null,
            ),
            confirming
              ? h(
                'div',
                { className: 'gf-confirm', role: 'alert' },
                h(
                  'div',
                  { className: 'gf-confirm-text' },
                  h('div', { className: 'gf-confirm-title' }, t('panel.confirm.title')),
                  h('div', { className: 'gf-confirm-body' }, created ? t('panel.confirm.body') : t('panel.confirm.bodyModified')),
                ),
                h(
                  'div',
                  { className: 'gf-confirm-actions' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'gf-btn',
                      disabled: busy,
                      onClick: () => setConfirmId(''),
                    },
                    t('panel.confirm.cancel'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'gf-btn danger solid',
                      disabled: busy,
                      onClick: () => { deleteFile(record) },
                    },
                    busy ? t('panel.confirm.deleting') : t('panel.confirm.delete'),
                  ),
                ),
              )
              : null,
          )
        }

        let body = null
        if (!loaded && loading) {
          body = h('div', { className: 'gf-loading' }, t('panel.loading'))
        } else if (loaded && data.records.length === 0) {
          body = renderEmpty(t('panel.empty.title'), t('panel.empty.body'), h('div', { className: 'gf-empty-note' }, t('panel.empty.note')))
        } else if (loaded && groups.length === 0) {
          body = renderEmpty(
            t('panel.empty.search'),
            t('panel.empty.searchBody'),
            h('button', { type: 'button', className: 'gf-btn', onClick: () => setQuery('') }, t('panel.empty.searchClear')),
          )
        } else {
          body = h(
            React.Fragment,
            null,
            groups.map((group, index) => {
              const expanded = isGroupExpanded(group.id)
              const groupBusy = busyGroupId === group.id
              const groupConfirming = confirmGroupId === group.id
              const createdCount = group.rows.filter((record) => record.action === 'created').length
              const modifiedCount = group.rows.length - createdCount
              const bodyId = `gf-group-body-${index}`
              const groupTotal = group.total ?? group.rows.length
              return h(
                'section',
                { key: group.id, className: expanded ? 'gf-session expanded' : 'gf-session collapsed' },
                h(
                  'div',
                  { className: 'gf-session-header' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'gf-session-head',
                      'aria-expanded': expanded,
                      'aria-controls': expanded ? bodyId : undefined,
                      title: expanded ? t('panel.group.collapseAria') : t('panel.group.expandAria'),
                      onClick: () => { toggleGroup(group.id) },
                    },
                    h('span', { className: 'gf-chevron', 'aria-hidden': true }, h(Icon, { name: 'chevron', size: 14 })),
                    h(Icon, { name: 'folder', size: 15 }),
                    h('span', { className: 'gf-session-title', title: group.title }, group.title),
                    createdCount > 0
                      ? h('span', { className: 'gf-mini created' }, `${t('panel.badge.created')} ${createdCount}`)
                      : null,
                    modifiedCount > 0
                      ? h('span', { className: 'gf-mini modified' }, `${t('panel.badge.modified')} ${modifiedCount}`)
                      : null,
                    h('span', { className: 'gf-count' }, `${group.rows.length} ${t('panel.summary.files')}`),
                    h(
                      'span',
                      { className: 'gf-session-time' },
                      `${t('panel.time.latest')} ${formatTime(Math.max(...group.rows.map((record) => record.lastAt || 0)), localeId)}`,
                    ),
                    h('span', { className: 'gf-toggle-hint' }, expanded ? t('panel.group.collapse') : t('panel.group.expand')),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'gf-btn danger gf-group-clear',
                      disabled: loading || Boolean(busyGroupId) || Boolean(busyId),
                      title: t('panel.group.clearHint'),
                      'aria-label': `${t('panel.group.clearAria')}: ${group.title}`,
                      onClick: () => {
                        setConfirmGroupId(group.id)
                        setConfirmId('')
                        setMenuId('')
                        setMenuPos(null)
                      },
                    },
                    h(Icon, { name: 'trash', size: 12 }),
                    h('span', { className: 'gf-group-clear-label' }, t('panel.group.clear')),
                  ),
                ),
                groupConfirming
                  ? h(
                    'div',
                    { className: 'gf-confirm gf-group-confirm', role: 'alert' },
                    h(
                      'div',
                      { className: 'gf-confirm-text' },
                      h('div', { className: 'gf-confirm-title' }, t('panel.group.clearTitle')),
                      h('div', { className: 'gf-confirm-body' }, t('panel.group.clearBody').replace('{count}', String(groupTotal))),
                    ),
                    h(
                      'div',
                      { className: 'gf-confirm-actions' },
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'gf-btn',
                          disabled: groupBusy,
                          onClick: () => { setConfirmGroupId('') },
                        },
                        t('panel.confirm.cancel'),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'gf-btn danger solid',
                          disabled: groupBusy,
                          onClick: () => { clearGroup(group) },
                        },
                        groupBusy ? t('panel.group.clearBusy') : t('panel.group.clearConfirm'),
                      ),
                    ),
                  )
                  : null,
                expanded
                  ? h(
                    'div',
                    { id: bodyId, className: 'gf-rows', role: 'region', 'aria-label': group.title },
                    group.rows.map((record) => renderRow(record, groupBusy)),
                  )
                  : null,
              )
            }),
            h('div', { className: 'gf-foot-note' }, t('panel.note')),
          )
        }

        return h(
          'div',
          { className: 'gf-root' },
          h('style', null, STYLES),
          h(
            'div',
            { className: 'gf-frame' },
            h(
              'div',
              { className: 'gf-head' },
              h(
                'div',
                { className: 'gf-title-wrap' },
                h('h1', { className: 'gf-title' }, t('panel.title')),
                h('p', { className: 'gf-sub' }, t('panel.subtitle')),
              ),
              h(
                'div',
                { className: 'gf-head-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'gf-btn',
                    disabled: loading || refreshing,
                    onClick: () => { loadList(true) },
                  },
                  h(Icon, { name: 'refresh', size: 13 }),
                  h('span', null, refreshing ? `${t('panel.refresh')}…` : t('panel.refresh')),
                ),
                h(
                  'button',
                  { type: 'button', className: 'gf-btn', onClick: goToConversation },
                  h(Icon, { name: 'back', size: 13 }),
                  h('span', null, t('panel.back')),
                ),
              ),
            ),
            h(
              'div',
              { className: 'gf-toolbar' },
              h(
                'div',
                { className: 'gf-search' },
                h('span', { className: 'gf-search-icon' }, h(Icon, { name: 'search', size: 15 })),
                h('input', {
                  type: 'search',
                  className: 'gf-search-input',
                  value: query,
                  placeholder: t('panel.search.placeholder'),
                  'aria-label': t('panel.search.aria'),
                  spellCheck: false,
                  onChange: (event) => {
                    setQuery(event.target.value)
                    setConfirmGroupId('')
                    setConfirmId('')
                    setMenuId('')
                    setMenuPos(null)
                  },
                }),
              ),
              groups.length > 0
                ? h(
                  'div',
                  { className: 'gf-view-actions', role: 'group', 'aria-label': t('panel.group.controls') },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'gf-btn',
                      disabled: loading || allExpanded,
                      onClick: () => { setAllGroups(true) },
                    },
                    h(Icon, { name: 'expandAll', size: 13 }),
                    h('span', null, t('panel.group.expandAll')),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'gf-btn',
                      disabled: loading || allCollapsed,
                      onClick: () => { setAllGroups(false) },
                    },
                    h(Icon, { name: 'collapseAll', size: 13 }),
                    h('span', null, t('panel.group.collapseAll')),
                  ),
                )
                : null,
              h(
                'div',
                { className: 'gf-summary' },
                h('span', null, h('b', null, String(totalFiles))),
                h('span', null, t('panel.summary.files')),
                h('span', { 'aria-hidden': true }, '·'),
                h('span', null, h('b', null, String(totalConvs))),
                h('span', null, t('panel.summary.convs')),
              ),
            ),
            loadError && loaded
              ? h(
                'div',
                { className: 'gf-error', role: 'alert' },
                h('span', { className: 'gf-error-text' }, `${t('panel.loadError')}${loadError}`),
                h('button', { type: 'button', className: 'gf-btn', onClick: () => { loadList(true) } }, t('panel.retry')),
              )
              : null,
            !loaded && loadError
              ? h(
                'div',
                { className: 'gf-error', role: 'alert' },
                h('span', { className: 'gf-error-text' }, `${t('panel.loadError')}${loadError}`),
                h('button', { type: 'button', className: 'gf-btn', onClick: () => { loadList(true) } }, t('panel.retry')),
              )
              : null,
            h('div', { className: 'gf-scroll' }, body),
          ),
          toast
            ? h('div', { key: toast.key, className: toast.kind === 'error' ? 'gf-toast error' : 'gf-toast', role: 'status' }, toast.text)
            : null,
        )
      }
    }

    return {
      inject: [
        'slots',
        'locale',
        'layout',
        'remote',
        'remote.desktopFiles',
        'fileActions',
        'sidebarRight',
        'uiWorkspace',
        'sessions',
        'conversation',
      ],
      apply(ctx) {
        const locale = ctx.locale

        ctx.effect(() => {
          const disposeEn = locale.register(NS, 'en', DICTS.en)
          const disposeZh = locale.register(NS, 'zh', DICTS.zh)
          return () => {
            disposeZh()
            disposeEn()
          }
        }, 'dsh-generated-files:locale')

        const t = locale.bind(NS)

        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            {
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: 21,
              label: () => t('entry.label'),
            },
            createSidebarIcon(),
          ),
        )

        ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: PANEL_ID }, createPanel(ctx, locale)),
        )
      },
    }
  },
})

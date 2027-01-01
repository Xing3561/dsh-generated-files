/**
 * Host half of the "AI 文件足迹" plugin.
 *
 * It observes DSH tool executions and records files that AI created or modified,
 * grouped by the conversation that caused the write. The client half renders the
 * sidebar entry and panel; this file also exposes the plugin's small HTTP API
 * under /dsh-generated-files/api.
 */
import fs from 'node:fs'
import path from 'node:path'
import {
  FileRegistry,
  defaultStorePath,
  snapshotTree,
  diffSnapshots,
  parseToolArgs,
  normalizeAbsolute,
  normalizeRoot,
  isWithin,
  locateDeletable,
  statFile,
} from './lib/core.js'

export const name = 'dsh-generated-files'
export const inject = ['webServer', 'connection', 'connection.authentication']

const ROUTE = '/dsh-generated-files'
const DIRECT_WRITE = new Set(['write', 'write_file', 'create_file'])
const DIRECT_EDIT = new Set(['edit', 'edit_file', 'replace_in_file'])
const PATCH_TOOLS = new Set(['apply_patch'])
const DIRECT_TOOLS = new Set([...DIRECT_WRITE, ...DIRECT_EDIT, ...PATCH_TOOLS])

/**
 * Only execution-style tools can produce files indirectly (a command, script
 * or interpreter). Their effect is detected by comparing workspace snapshots.
 * Everything else — reads, UI automation, plugin management, session and
 * inspector tools — must never trigger a snapshot: a long-running GUI or
 * management call would otherwise attribute unrelated apps' background writes
 * (same folder) to the DSH tool being observed.
 */
const SNAPSHOT_TOOLS = new Set([
  'pwsh',
  'powershell',
  'bash',
  'sh',
  'zsh',
  'cmd',
  'shell',
  'terminal',
  'run_command',
  'run_shell_command',
  'run_terminal_cmd',
  'execute_command',
  'exec_command',
  'exec',
  'python',
  'python3',
  'py',
  'node',
  'nodejs',
  'deno',
  'bun',
  'ruby',
  'perl',
  'php',
])

function getSvc(ctx, key) {
  try {
    if (typeof ctx?.get === 'function') return ctx.get(key)
    return ctx?.[key]
  } catch {
    return undefined
  }
}

function warn(ctx, message, error) {
  try {
    const logger = typeof ctx?.logger === 'function' ? ctx.logger('dsh-generated-files') : ctx?.logger
    if (logger && typeof logger.warn === 'function') {
      logger.warn(message, error)
    } else if (error !== undefined) {
      console.warn(`[dsh-generated-files] ${message}`, error)
    } else {
      console.warn(`[dsh-generated-files] ${message}`)
    }
  } catch {
    /* Logging must never break a tool call. */
  }
}

function realPathSafe(target) {
  try {
    return fs.realpathSync(target)
  } catch {
    return null
  }
}

function resolveAgainst(cwd, raw) {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed.includes('\0')) return null
  try {
    if (path.isAbsolute(trimmed)) return path.resolve(trimmed)
    if (cwd) return path.resolve(cwd, trimmed)
  } catch {
    return null
  }
  return null
}

function resolveCwd(ctx, exec) {
  try {
    const session = exec?.agent?.session
    if (session) {
      const wd = getSvc(ctx, 'workingDirectory')
      if (wd && typeof wd.get === 'function') {
        try {
          const dir = normalizeRoot(wd.get(session))
          if (dir) return dir
        } catch {
          /* fall through to the header cwd */
        }
      }
      const headerCwd = normalizeRoot(session.header?.cwd)
      if (headerCwd) return headerCwd
    }
  } catch {
    /* fall through to the tool host */
  }
  try {
    const hostCwd = normalizeRoot(exec?.host?.cwd)
    if (hostCwd) return hostCwd
  } catch {
    /* no cwd available */
  }
  return null
}

/** Resolve the conversation that owns a tool execution (subagents roll up to their parent). */
function resolveSession(ctx, exec) {
  const session = exec?.agent?.session
  const originalSessionId = typeof session?.id === 'string' && session.id ? session.id : null
  if (!originalSessionId) return null
  let rootId = originalSessionId
  let header = session.header
  let guard = 0
  while (header && header.origin === 'subagent' && header.parentSession && guard < 64) {
    guard += 1
    const parentId = header.parentSession
    rootId = parentId
    let parentSession
    try {
      parentSession = getSvc(ctx, 'sessions')?.get?.(parentId)
    } catch {
      parentSession = undefined
    }
    if (!parentSession || !parentSession.header) break
    header = parentSession.header
  }
  return { sessionId: rootId, originalSessionId }
}

function callKey(exec) {
  const callId = exec?.callId
  if (typeof callId !== 'string' || !callId) return null
  const sessionId = resolveSessionIdOnly(exec) || 'unknown'
  return `${sessionId}:${callId}`
}

function resolveSessionIdOnly(exec) {
  const session = exec?.agent?.session
  if (typeof session?.id === 'string' && session.id) return session.id
  if (typeof exec?.agent?.id === 'string' && exec.agent.id) return exec.agent.id
  return null
}

/* ------------------------------------------------------------------ */
/* Observing tool executions                                           */
/* ------------------------------------------------------------------ */

function createObserver(ctx, registry) {
  /** callKey -> { cwd, pre, at } for tools whose effect we detect via snapshots. */
  const pending = new Map()

  function prepare(exec) {
    const toolName = typeof exec?.name === 'string' ? exec.name : ''
    const lower = toolName.toLowerCase()
    if (!toolName || DIRECT_TOOLS.has(lower) || !SNAPSHOT_TOOLS.has(lower)) return
    const key = callKey(exec)
    if (!key) return
    const session = resolveSession(ctx, exec)
    if (!session) return
    const cwd = resolveCwd(ctx, exec)
    if (!cwd) return
    if (pending.size > 200) {
      const cutoff = Date.now() - 10 * 60 * 1000
      for (const [entryKey, entry] of pending) {
        if (entry.at < cutoff) pending.delete(entryKey)
      }
    }
    const pre = snapshotTree(cwd)
    if (!pre.ok) return
    pending.set(key, { cwd, pre, at: Date.now() })
  }

  function before(exec, next) {
    try {
      prepare(exec)
    } catch (error) {
      warn(ctx, 'prepare failed', error)
    }
    return next()
  }

  function after(exec, result) {
    try {
      observe(exec, result)
    } catch (error) {
      warn(ctx, 'observe failed', error)
    }
  }

  function observe(exec, result) {
    const toolName = typeof exec?.name === 'string' ? exec.name : ''
    const lower = toolName.toLowerCase()
    const key = callKey(exec)
    const entry = key ? pending.get(key) : undefined
    if (key) pending.delete(key)

    const session = resolveSession(ctx, exec)
    if (!session) return

    if (result?.isError === true) {
      // A failed command may still have changed files. Do not record it; a later
      // snapshot baseline is always captured fresh, so its leftovers are not
      // attributed to the next successful tool call.
      return
    }

    const cwd = entry?.cwd ?? resolveCwd(ctx, exec)
    const now = Date.now()
    let observations = []
    let removals = []

    if (DIRECT_TOOLS.has(lower)) {
      const direct = directOutcomes(lower, parseToolArgs(exec?.arguments), result, cwd)
      observations = direct.observations
      removals = direct.removals
    } else if (entry) {
      const post = snapshotTree(entry.cwd)
      if (entry.pre.ok && post.ok) {
        observations = diffSnapshots(entry.pre.files, post.files).map((change) => ({
          filePath: change.filePath,
          action: change.action,
        }))
      }
    }

    if (observations.length === 0 && removals.length === 0) return

    let mutated = false
    const workspaceRoot = cwd ? normalizeRoot(cwd) : null
    for (const observation of observations) {
      const record = registry.upsert({
        filePath: observation.filePath,
        action: observation.action,
        sessionId: session.sessionId,
        originalSessionId: session.originalSessionId,
        workspaceRoot,
        tool: toolName,
        now,
      })
      if (record) mutated = true
    }
    for (const removal of removals) {
      if (registry.removeByPath(session.sessionId, removal)) mutated = true
      // The capture-time root may be unresolved for a subagent; also try the
      // execution's own session id so stale duplicates are cleared as well.
      if (session.originalSessionId !== session.sessionId
        && registry.removeByPath(session.originalSessionId, removal)) mutated = true
    }
    if (mutated) {
      try {
        registry.save()
      } catch (error) {
        warn(ctx, 'saving records failed', error)
      }
    }
  }

  return { before, after }
}

/**
 * Read files and operations straight out of the final tool result. Built-in
 * write/edit/apply_patch tools return canonical values that already carry the
 * file paths and the create/update operation, so no filesystem guesswork is
 * needed for them. A conservative args/patch fallback covers compatible tools.
 */
function directOutcomes(lower, args, result, cwd) {
  const observations = []
  const removals = []
  const value = result?.value
  const obj = value && typeof value === 'object' && !Array.isArray(value) ? value : null

  if (DIRECT_WRITE.has(lower)) {
    let target = null
    let action = 'modified'
    if (obj && typeof obj.path === 'string') {
      target = resolveAgainst(cwd, obj.path)
      if (obj.operation === 'create') action = 'created'
    }
    if (!target) {
      const raw = args?.file_path ?? args?.path ?? args?.filePath ?? args?.target ?? args?.filename ?? args?.file
      target = resolveAgainst(cwd, raw)
    }
    if (target) observations.push({ filePath: target, action })
  } else if (DIRECT_EDIT.has(lower)) {
    let target = obj && typeof obj.path === 'string' ? resolveAgainst(cwd, obj.path) : null
    if (!target) {
      const raw = args?.file_path ?? args?.path ?? args?.filePath ?? args?.target ?? args?.filename ?? args?.file
      target = resolveAgainst(cwd, raw)
    }
    if (target) observations.push({ filePath: target, action: 'modified' })
  } else if (PATCH_TOOLS.has(lower)) {
    if (obj && Array.isArray(obj.operations)) {
      for (const op of obj.operations) {
        if (!op || op.status !== 'completed') continue
        const kind = op.kind
        const source = resolveAgainst(cwd, op.path)
        const destination = resolveAgainst(cwd, op.destination || op.path)
        if (kind === 'delete') {
          if (source) removals.push(source)
        } else if (kind === 'move') {
          if (source) removals.push(source)
          if (destination) observations.push({ filePath: destination, action: 'modified' })
        } else if (kind === 'add') {
          if (destination) observations.push({ filePath: destination, action: 'created' })
        } else {
          if (destination) observations.push({ filePath: destination, action: 'modified' })
        }
      }
    } else {
      const text = typeof args?.input === 'string' ? args.input : (typeof args?.patch === 'string' ? args.patch : '')
      observations.push(...patchTextOutcomes(text, cwd, removals))
    }
  }

  return {
    observations: dedupeObservations(observations),
    removals: [...new Set(removals)],
  }
}

function patchTextOutcomes(text, cwd, removals) {
  const observations = []
  if (typeof text !== 'string' || !text) return observations
  let lastUpdate = null
  for (const line of text.split(/\r?\n/)) {
    let match = /^\*\*\* Add File:\s*(.+?)\s*$/.exec(line)
    if (match) {
      const target = resolveAgainst(cwd, match[1])
      if (target) observations.push({ filePath: target, action: 'created' })
      lastUpdate = null
      continue
    }
    match = /^\*\*\* Update File:\s*(.+?)\s*$/.exec(line)
    if (match) {
      lastUpdate = match[1]
      const target = resolveAgainst(cwd, match[1])
      if (target) observations.push({ filePath: target, action: 'modified' })
      continue
    }
    match = /^\*\*\* Move to:\s*(.+?)\s*$/.exec(line)
    if (match) {
      if (lastUpdate) {
        const source = resolveAgainst(cwd, lastUpdate)
        if (source) removals.push(source)
      }
      const destination = resolveAgainst(cwd, match[1])
      if (destination) observations.push({ filePath: destination, action: 'modified' })
      lastUpdate = null
      continue
    }
    match = /^\*\*\* Delete File:\s*(.+?)\s*$/.exec(line)
    if (match) {
      const target = resolveAgainst(cwd, match[1])
      if (target) removals.push(target)
      lastUpdate = null
    }
  }
  return observations
}

function dedupeObservations(observations) {
  const map = new Map()
  for (const observation of observations) {
    if (!observation?.filePath) continue
    const key = process.platform === 'win32' ? observation.filePath.toLowerCase() : observation.filePath
    const prior = map.get(key)
    if (!prior || (prior.action !== 'created' && observation.action === 'created')) {
      map.set(key, observation)
    }
  }
  return [...map.values()]
}

/* ------------------------------------------------------------------ */
/* Listing: titles and workspace membership                            */
/* ------------------------------------------------------------------ */

function createCatalog(ctx) {
  let sessionMapCache = { at: 0, map: new Map() }
  const titleCache = new Map()

  async function getSessionMap() {
    const now = Date.now()
    if (now - sessionMapCache.at < 10000 && sessionMapCache.map.size > 0) return sessionMapCache.map
    const map = new Map()
    try {
      const live = getSvc(ctx, 'sessions')?.list?.() ?? []
      for (const session of live) {
        const id = session?.id ?? session?.header?.id
        const header = session?.header
        if (typeof id === 'string' && header) map.set(id, header)
      }
    } catch {
      /* live listing is best-effort */
    }
    try {
      const sq = getSvc(ctx, 'sessionQuery')
      if (sq && typeof sq.listSessions === 'function') {
        const records = await sq.listSessions()
        for (const record of records || []) {
          const header = record?.header ?? record
          const id = header?.id ?? record?.id
          if (typeof id === 'string') map.set(id, header)
        }
      }
    } catch {
      /* persisted listing is best-effort */
    }
    sessionMapCache = { at: now, map }
    return map
  }

  function rootIdFor(map, id) {
    let current = id
    let guard = 0
    while (guard < 64) {
      guard += 1
      const header = map.get(current)
      if (header && header.origin === 'subagent' && typeof header.parentSession === 'string' && header.parentSession) {
        current = header.parentSession
        continue
      }
      break
    }
    return current
  }

  async function getTitles(ids) {
    const titles = new Map()
    if (ids.length === 0) return titles
    const now = Date.now()
    const missing = []
    for (const id of ids) {
      const cachedEntry = titleCache.get(id)
      if (cachedEntry && now - cachedEntry.at < 15000) {
        titles.set(id, cachedEntry.title)
      } else {
        missing.push(id)
      }
    }
    if (missing.length === 0) return titles

    const remaining = new Set(missing)
    try {
      const sessionsSvc = getSvc(ctx, 'sessions')
      const titleSvc = getSvc(ctx, 'sessionTitle')
      if (sessionsSvc && titleSvc && typeof titleSvc.get === 'function') {
        for (const id of [...remaining]) {
          try {
            const session = sessionsSvc.get?.(id)
            if (!session) continue
            const snapshot = titleSvc.get(session)
            if (snapshot && typeof snapshot.title === 'string' && snapshot.title) {
              titles.set(id, snapshot.title)
              titleCache.set(id, { title: snapshot.title, at: now })
              remaining.delete(id)
            }
          } catch {
            /* try the persisted query below */
          }
        }
      }
    } catch {
      /* ignore */
    }

    if (remaining.size > 0) {
      const sq = getSvc(ctx, 'sessionQuery')
      if (sq) {
        const list = [...remaining]
        try {
          if (typeof sq.readTitleSnapshots === 'function') {
            const results = await sq.readTitleSnapshots(list)
            for (const item of results || []) {
              if (item?.status !== 'fulfilled') continue
              const title = item.value?.title?.title
              if (typeof title === 'string' && title) {
                titles.set(item.sessionId, title)
                titleCache.set(item.sessionId, { title, at: now })
              }
            }
          } else if (typeof sq.readTitle === 'function') {
            for (const id of list) {
              try {
                const snapshot = await sq.readTitle(id)
                if (snapshot && typeof snapshot.title === 'string' && snapshot.title) {
                  titles.set(id, snapshot.title)
                  titleCache.set(id, { title: snapshot.title, at: now })
                }
              } catch {
                /* one missing title must not fail the list */
              }
            }
          }
        } catch (error) {
          warn(ctx, 'reading session titles failed', error)
        }
      }
    }
    return titles
  }

  function workspaceVerdict(workspaceRoot, filePath) {
    const normalizedRoot = normalizeRoot(workspaceRoot)
    if (!normalizedRoot) return { inWorkspace: false, relativePath: '' }
    let root = normalizedRoot
    let target = filePath
    if (!isWithin(root, target)) {
      const realRoot = realPathSafe(root)
      const parentReal = realPathSafe(path.dirname(target))
      if (realRoot && parentReal) {
        root = realRoot
        target = path.join(parentReal, path.basename(target))
      }
    }
    if (!isWithin(root, target)) return { inWorkspace: false, relativePath: '' }
    let rel = path.relative(root, target)
    return { inWorkspace: true, relativePath: rel.split(path.sep).join('/') }
  }

  function groupIdForRecord(record, map) {
    const originalSessionId = record.originalSessionId || record.sessionId
    if (map.has(originalSessionId)) return rootIdFor(map, originalSessionId)
    if (map.has(record.sessionId)) return rootIdFor(map, record.sessionId)
    return record.sessionId
  }

  /** Record ids that currently belong to one conversation group. */
  async function groupRecordIds(registry, sessionId) {
    if (typeof sessionId !== 'string' || !sessionId) return []
    const map = await getSessionMap()
    return registry.records
      .filter((record) => groupIdForRecord(record, map) === sessionId)
      .map((record) => record.id)
  }

  async function buildPayload(registry) {
    const map = await getSessionMap()
    const items = []
    for (const record of registry.records) {
      const filePath = normalizeAbsolute(record.filePath) || record.filePath
      const originalSessionId = record.originalSessionId || record.sessionId
      const groupId = groupIdForRecord(record, map)
      const workspaceRoot = normalizeRoot(record.workspaceRoot)
      const verdict = workspaceVerdict(workspaceRoot, filePath)
      const stat = statFile(filePath)
      items.push({
        id: record.id,
        filePath,
        fileName: record.fileName || path.basename(filePath),
        sessionId: groupId,
        originalSessionId,
        action: record.action === 'created' ? 'created' : 'modified',
        firstAt: record.firstAt,
        lastAt: record.lastAt,
        tool: record.tool || '',
        workspaceRoot,
        inWorkspace: verdict.inWorkspace,
        relativePath: verdict.relativePath,
        exists: Boolean(stat),
        size: stat ? stat.size : record.size,
        mtimeMs: stat ? stat.mtimeMs : record.mtimeMs,
      })
    }
    items.sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0))

    const groups = new Map()
    for (const item of items) {
      let group = groups.get(item.sessionId)
      if (!group) {
        group = { id: item.sessionId, count: 0, firstAt: item.firstAt, lastAt: item.lastAt }
        groups.set(item.sessionId, group)
      }
      group.count += 1
      if (item.firstAt < group.firstAt) group.firstAt = item.firstAt
      if (item.lastAt > group.lastAt) group.lastAt = item.lastAt
    }
    const titles = await getTitles([...groups.keys()])
    const sessions = [...groups.values()]
      .map((group) => ({
        id: group.id,
        title: titles.get(group.id) || null,
        count: group.count,
        firstAt: group.firstAt,
        lastAt: group.lastAt,
      }))
      .sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0))

    return { records: items, sessions, serverTime: Date.now() }
  }

  return { buildPayload, groupRecordIds }
}

/* ------------------------------------------------------------------ */
/* HTTP API                                                            */
/* ------------------------------------------------------------------ */

function sendJson(res, status, data) {
  if (res.headersSent || res.writableEnded) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(JSON.stringify(data))
}

const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.ts': 'text/plain; charset=utf-8',
  '.tsx': 'text/plain; charset=utf-8',
  '.jsx': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.yml': 'text/plain; charset=utf-8',
  '.yaml': 'text/plain; charset=utf-8',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.zip': 'application/zip',
}

function contentTypeFor(fileName) {
  const ext = path.extname(String(fileName || '')).toLowerCase()
  return MIME_BY_EXT[ext] || 'application/octet-stream'
}

function contentDispositionFor(fileName) {
  const name = String(fileName || 'file')
  const fallback = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_') || 'file'
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(name)}`
}

function readJsonBody(req, maxBytes = 16384) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let settled = false
    const finish = (error, value) => {
      if (settled) return
      settled = true
      if (error) reject(error)
      else resolve(value)
    }
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > maxBytes) {
        const error = new Error('请求内容过长')
        error.status = 413
        finish(error)
        try { req.destroy() } catch { /* ignore */ }
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        finish(null, JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch {
        const error = new Error('请求不是有效的 JSON')
        error.status = 400
        finish(error)
      }
    })
    req.on('error', (error) => finish(error))
  })
}

function createHandler(ctx, registry) {
  const catalog = createCatalog(ctx)

  return async function handler(req, res) {
    try {
      const connection = getSvc(ctx, 'connection')
      if (!connection || typeof connection.admit !== 'function') {
        sendJson(res, 503, { error: 'UNAVAILABLE', message: '宿主连接服务不可用' })
        return
      }
      let admission
      try {
        admission = await connection.admit({ headers: req.headers || {} })
      } catch {
        sendJson(res, 503, { error: 'UNAVAILABLE', message: '宿主连接服务不可用' })
        return
      }
      if (admission?.rejection != null) {
        const status = [401, 403, 503].includes(admission.rejection) ? admission.rejection : 403
        sendJson(res, status, { error: 'FORBIDDEN', message: '未授权的请求' })
        return
      }
      if (!admission?.peer) {
        sendJson(res, 503, { error: 'UNAVAILABLE', message: '宿主连接服务不可用' })
        return
      }

      let url
      try {
        url = new URL(req.url || '/', 'http://127.0.0.1')
      } catch {
        sendJson(res, 400, { error: 'BAD_REQUEST', message: '请求地址无效' })
        return
      }
      const method = String(req.method || 'GET').toUpperCase()
      const pathname = url.pathname

      if (pathname === `${ROUTE}/api/raw`) {
        if (method !== 'GET') {
          sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED', message: '只支持 GET' })
          return
        }
        const id = url.searchParams.get('id') || ''
        const record = registry.get(id)
        if (!record) {
          sendJson(res, 404, { error: 'NOT_FOUND', message: '记录不存在，可能已被移除' })
          return
        }
        const filePath = normalizeAbsolute(record.filePath) || record.filePath
        let stat
        try {
          stat = fs.statSync(filePath)
        } catch {
          sendJson(res, 404, { error: 'FILE_MISSING', message: '文件已不存在' })
          return
        }
        if (!stat.isFile()) {
          sendJson(res, 400, { error: 'NOT_A_FILE', message: '目标不是普通文件' })
          return
        }
        const fileName = record.fileName || path.basename(filePath)
        res.writeHead(200, {
          'content-type': contentTypeFor(fileName),
          'content-length': stat.size,
          'content-disposition': contentDispositionFor(fileName),
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
        })
        await new Promise((resolve) => {
          const stream = fs.createReadStream(filePath)
          let done = false
          const finish = () => {
            if (done) return
            done = true
            resolve()
          }
          stream.on('error', () => {
            try { res.destroy() } catch { /* ignore */ }
            finish()
          })
          res.on('close', finish)
          stream.on('end', finish)
          stream.pipe(res)
        })
        return
      }

      if (pathname === `${ROUTE}/api/list`) {
        if (method !== 'GET') {
          sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED', message: '只支持 GET' })
          return
        }
        const payload = await catalog.buildPayload(registry)
        sendJson(res, 200, payload)
        return
      }

      if (pathname === `${ROUTE}/api/forget`
        || pathname === `${ROUTE}/api/forget-group`
        || pathname === `${ROUTE}/api/delete-file`) {
        if (method !== 'POST') {
          sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED', message: '只支持 POST' })
          return
        }
        const contentType = String(req.headers?.['content-type'] || '').toLowerCase()
        if (!contentType.startsWith('application/json')) {
          sendJson(res, 415, { error: 'JSON_REQUIRED', message: '需要 JSON 请求' })
          return
        }
        let body
        try {
          body = await readJsonBody(req)
        } catch (error) {
          sendJson(res, error?.status || 400, { error: 'BAD_REQUEST', message: error?.message || '请求格式不正确' })
          return
        }
        if (pathname === `${ROUTE}/api/forget-group`) {
          // Clear one conversation's attribution only. This endpoint never
          // touches disk, so files shared with (or referenced by) other
          // conversations keep both their contents and their other records.
          const sessionId = typeof body?.sessionId === 'string' ? body.sessionId : ''
          if (!sessionId) {
            sendJson(res, 400, { error: 'SESSION_REQUIRED', message: '缺少对话标识' })
            return
          }
          if (body?.confirm !== true) {
            sendJson(res, 400, { error: 'CONFIRM_REQUIRED', message: '清空记录需要确认' })
            return
          }
          const removedIds = new Set(await catalog.groupRecordIds(registry, sessionId))
          const before = registry.records
          const kept = before.filter((record) => !removedIds.has(record.id))
          const removedCount = before.length - kept.length
          if (removedCount > 0) {
            registry.records = kept
            try {
              registry.save()
            } catch (error) {
              registry.records = before
              sendJson(res, 500, { error: 'SAVE_FAILED', message: `保存记录失败：${error?.message || String(error)}` })
              return
            }
          }
          sendJson(res, 200, { ok: true, sessionId, removedCount })
          return
        }

        const id = typeof body?.id === 'string' ? body.id : ''
        const record = registry.get(id)
        if (!record) {
          sendJson(res, 404, { error: 'NOT_FOUND', message: '记录不存在，可能已被移除' })
          return
        }

        if (pathname === `${ROUTE}/api/forget`) {
          registry.remove(record.id)
          try {
            registry.save()
          } catch (error) {
            sendJson(res, 500, { error: 'SAVE_FAILED', message: `保存记录失败：${error?.message || String(error)}` })
            return
          }
          sendJson(res, 200, { ok: true, id: record.id })
          return
        }

        // ---- delete a real file -------------------------------------
        if (body?.confirm !== true) {
          sendJson(res, 400, { error: 'CONFIRM_REQUIRED', message: '删除文件需要确认' })
          return
        }
        const workspaceRoot = normalizeRoot(record.workspaceRoot)
        const rawInside = workspaceRoot ? isWithin(workspaceRoot, normalizeAbsolute(record.filePath) || record.filePath) : false
        let inside = rawInside
        if (!inside && workspaceRoot) {
          const realRoot = realPathSafe(workspaceRoot)
          const parentReal = realPathSafe(path.dirname(record.filePath))
          if (realRoot && parentReal) inside = isWithin(realRoot, path.join(parentReal, path.basename(record.filePath)))
        }
        if (!inside) {
          sendJson(res, 403, { error: 'OUTSIDE_WORKSPACE', message: '只能删除工作区内的文件，工作区外的文件只能移除记录' })
          return
        }
        const located = locateDeletable(workspaceRoot, record.filePath)
        if (located.ok) {
          try {
            fs.unlinkSync(located.candidate)
          } catch (error) {
            sendJson(res, 500, { error: 'DELETE_FAILED', message: `删除文件失败：${error?.message || String(error)}` })
            return
          }
          registry.remove(record.id)
          try {
            registry.save()
          } catch (error) {
            sendJson(res, 500, { error: 'SAVE_FAILED', message: `文件已删除，但保存记录失败：${error?.message || String(error)}` })
            return
          }
          sendJson(res, 200, { ok: true, id: record.id, deletedFile: true, fileMissing: false })
          return
        }
        if (located.code === 'MISSING') {
          // The file is already gone: clearing the stale record succeeds.
          registry.remove(record.id)
          try {
            registry.save()
          } catch (error) {
            sendJson(res, 500, { error: 'SAVE_FAILED', message: `保存记录失败：${error?.message || String(error)}` })
            return
          }
          sendJson(res, 200, { ok: true, id: record.id, deletedFile: false, fileMissing: true })
          return
        }
        const messages = {
          OUTSIDE: '文件不在工作区内，已拒绝删除',
          NOT_A_FILE: '目标不是可删除的普通文件',
          NO_ROOT: '工作区不存在，无法删除文件',
          NO_PARENT: '目标目录不存在',
          STAT_FAILED: '无法访问目标文件',
        }
        const status = located.code === 'OUTSIDE' || located.code === 'NO_ROOT' ? 403 : (located.code === 'NOT_A_FILE' ? 400 : 409)
        sendJson(res, status, { error: located.code, message: messages[located.code] || '无法删除文件' })
        return
      }

      sendJson(res, 404, { error: 'NOT_FOUND', message: '接口不存在' })
    } catch (error) {
      warn(ctx, 'route request failed', error)
      if (!res.headersSent) {
        sendJson(res, 500, { error: 'INTERNAL_ERROR', message: '服务器内部错误' })
      }
    }
  }
}

export function apply(ctx) {
  const registry = new FileRegistry(defaultStorePath())
  if (registry.loadError) warn(ctx, 'the saved record file could not be read', registry.loadError)

  const observer = createObserver(ctx, registry)
  ctx.effect(() => ctx.on('tools/pre-execute', observer.before), 'dsh-generated-files:pre-execute')
  ctx.effect(() => ctx.on('tools/result', observer.after), 'dsh-generated-files:result')

  const handler = createHandler(ctx, registry)
  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: ROUTE, handler }),
    'dsh-generated-files:route',
  )
}

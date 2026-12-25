/**
 * Storage, workspace snapshotting, path safety and snapshot diffs for the
 * "AI生成的文件" plugin. No DSH / Cordis dependency lives here, so this module
 * can be exercised directly with Node.
 */
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import crypto from 'node:crypto'

export const STORE_FILE_NAME = 'generated-files-v1.json'
export const STORE_VERSION = 1
export const MAX_RECORDS = 20000

/** Directories that are dependencies, VCS metadata or transient caches. */
const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  '.hg',
  '.svn',
  '.pnpm-store',
  '__pycache__',
  '.pytest_cache',
  '.mypy_cache',
  '.ruff_cache',
  '.cache',
  '.parcel-cache',
  '.turbo',
  '.next',
  '.nuxt',
  // Desktop novel-writer projects keep their SQLite state in this folder; those
  // background commits belong to that app, not to the DSH tool being observed.
  '.ai-novel',
])

/** pip's transient build folders can hold thousands of files. */
const IGNORED_DIR_PATTERNS = [
  /^pip-(?:install|unpack|ephem-wheel-cache|build-tracker|build-env)-/i,
  /^pip-wheel-metadata$/i,
]

export function defaultStorePath(home) {
  const base = typeof home === 'string' && home
    ? home
    : (process.env.DSH_HOME || path.join(os.homedir(), '.dsh'))
  return path.join(base, STORE_FILE_NAME)
}

/** Normalize a path to an absolute, platform-native path. */
export function normalizeAbsolute(filePath) {
  if (typeof filePath !== 'string') return null
  const trimmed = filePath.trim()
  if (!trimmed || trimmed.includes('\0')) return null
  try {
    return path.resolve(trimmed)
  } catch {
    return null
  }
}

export function normalizeRoot(root) {
  if (typeof root !== 'string' || !root.trim()) return null
  try {
    return path.resolve(root)
  } catch {
    return null
  }
}

/** True when `target` is strictly inside `root` (not equal to it). */
export function isWithin(root, target) {
  if (typeof root !== 'string' || typeof target !== 'string' || !root || !target) return false
  let rel
  try {
    rel = path.relative(path.resolve(root), path.resolve(target))
  } catch {
    return false
  }
  if (!rel || rel === '.') return false
  if (path.isAbsolute(rel)) return false
  return rel !== '..' && !rel.startsWith(`..${path.sep}`)
}

function isIgnoredDirectory(name) {
  if (IGNORED_DIRS.has(name)) return true
  return IGNORED_DIR_PATTERNS.some((pattern) => pattern.test(name))
}

/**
 * Walk a workspace and record { absolute path -> "mtimeMs:size" } for regular
 * files. The result is marked `ok: false` when the walk hits its entry limit,
 * time budget, or cannot read the root, so callers never diff a partial tree.
 */
export function snapshotTree(root, options = {}) {
  const started = Date.now()
  const limit = Number.isFinite(options.limit) ? options.limit : 40000
  const budgetMs = Number.isFinite(options.budgetMs) ? options.budgetMs : 2500
  const files = new Map()
  if (typeof root !== 'string' || !root) {
    return { ok: false, files, count: 0, reason: 'no-root' }
  }
  let rootReal
  try {
    rootReal = fs.realpathSync(root)
  } catch {
    return { ok: false, files, count: 0, reason: 'no-root' }
  }
  const stack = [rootReal]
  while (stack.length > 0) {
    if (files.size > limit) {
      return { ok: false, files, count: files.size, reason: 'limit' }
    }
    if (Date.now() - started > budgetMs) {
      return { ok: false, files, count: files.size, reason: 'budget' }
    }
    const dir = stack.pop()
    let entries
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (isIgnoredDirectory(entry.name)) continue
        const full = path.join(dir, entry.name)
        let isVenv = false
        try {
          isVenv = fs.existsSync(path.join(full, 'pyvenv.cfg'))
        } catch {
          isVenv = false
        }
        if (isVenv) continue
        stack.push(full)
      } else if (entry.isFile()) {
        // SQLite sidecars are transient app state, never a user-facing output.
        if (/(?:-wal|-shm|-journal)$/i.test(entry.name)) continue
        const full = path.join(dir, entry.name)
        try {
          const stat = fs.lstatSync(full)
          if (stat.isFile()) files.set(full, `${stat.mtimeMs}:${stat.size}`)
        } catch {
          /* The file may have disappeared while walking. */
        }
        if (files.size > limit) {
          return { ok: false, files, count: files.size, reason: 'limit' }
        }
      }
    }
  }
  return { ok: true, files, count: files.size, reason: null }
}

/** Compare two complete snapshots; returns absolute paths with their change. */
export function diffSnapshots(pre, post) {
  const changes = []
  if (!(pre instanceof Map) || !(post instanceof Map)) return changes
  for (const [filePath, signature] of post) {
    if (!pre.has(filePath)) {
      changes.push({ filePath, action: 'created' })
    } else if (pre.get(filePath) !== signature) {
      changes.push({ filePath, action: 'modified' })
    }
  }
  return changes
}

export function parseToolArgs(raw) {
  if (raw && typeof raw === 'object') return raw
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  }
  return {}
}

export function statFile(filePath) {
  try {
    const stat = fs.statSync(filePath)
    if (!stat.isFile()) return null
    return { size: stat.size, mtimeMs: stat.mtimeMs }
  } catch {
    return null
  }
}

function recordKey(sessionId, filePath) {
  const normalized = process.platform === 'win32' ? filePath.toLowerCase() : filePath
  return `${sessionId}\u0000${normalized}`
}

function sanitizeStoredRecord(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (typeof raw.filePath !== 'string' || !raw.filePath) return null
  if (typeof raw.sessionId !== 'string' || !raw.sessionId) return null
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : crypto.randomUUID(),
    filePath: raw.filePath,
    fileName: typeof raw.fileName === 'string' && raw.fileName ? raw.fileName : path.basename(raw.filePath),
    sessionId: raw.sessionId,
    originalSessionId: typeof raw.originalSessionId === 'string' && raw.originalSessionId
      ? raw.originalSessionId
      : raw.sessionId,
    action: raw.action === 'created' ? 'created' : 'modified',
    firstAt: Number.isFinite(raw.firstAt) ? raw.firstAt : Date.now(),
    lastAt: Number.isFinite(raw.lastAt) ? raw.lastAt : (Number.isFinite(raw.firstAt) ? raw.firstAt : Date.now()),
    tool: typeof raw.tool === 'string' ? raw.tool : '',
    workspaceRoot: typeof raw.workspaceRoot === 'string' && raw.workspaceRoot ? raw.workspaceRoot : null,
    size: Number.isFinite(raw.size) ? raw.size : null,
    mtimeMs: Number.isFinite(raw.mtimeMs) ? raw.mtimeMs : null,
  }
}

/**
 * Durable record list. The plugin owns this file exclusively and rewrites it
 * atomically after each batch of tool observations.
 */
export class FileRegistry {
  constructor(storePath = defaultStorePath()) {
    this.storePath = storePath
    this.records = []
    this.loadError = null
    this.load()
  }

  load() {
    this.records = []
    this.loadError = null
    let text
    try {
      if (!fs.existsSync(this.storePath)) return
      text = fs.readFileSync(this.storePath, 'utf8')
    } catch (error) {
      this.loadError = error
      return
    }
    try {
      const parsed = JSON.parse(text)
      const list = Array.isArray(parsed?.records) ? parsed.records : []
      const seen = new Set()
      for (const raw of list) {
        const record = sanitizeStoredRecord(raw)
        if (!record) continue
        const key = recordKey(record.sessionId, record.filePath)
        if (seen.has(key)) continue
        seen.add(key)
        this.records.push(record)
      }
    } catch (error) {
      this.loadError = error
      // Keep a copy of an unreadable store instead of silently overwriting it.
      try {
        const backup = `${this.storePath}.corrupt-${Date.now()}.bak`
        fs.copyFileSync(this.storePath, backup)
      } catch {
        /* Backup is best-effort. */
      }
    }
  }

  get(id) {
    if (typeof id !== 'string' || !id) return undefined
    return this.records.find((record) => record.id === id)
  }

  /**
   * Insert or merge one observation.
   * `action` is 'created' or 'modified'; a record that was first seen as created
   * keeps that label after later edits.
   */
  upsert(observation) {
    const filePath = normalizeAbsolute(observation?.filePath)
    const sessionId = typeof observation?.sessionId === 'string' ? observation.sessionId : ''
    if (!filePath || !sessionId) return null
    const originalSessionId = typeof observation?.originalSessionId === 'string' && observation.originalSessionId
      ? observation.originalSessionId
      : sessionId
    const action = observation?.action === 'created' ? 'created' : 'modified'
    const now = Number.isFinite(observation?.now) ? observation.now : Date.now()
    const key = recordKey(sessionId, filePath)
    const existing = this.records.find((record) => recordKey(record.sessionId, record.filePath) === key)
    const stat = statFile(filePath)
    const workspaceRoot = normalizeRoot(observation?.workspaceRoot)
    if (existing) {
      if (action === 'created') existing.action = 'created'
      existing.filePath = filePath
      existing.fileName = path.basename(filePath)
      existing.originalSessionId = originalSessionId
      existing.lastAt = Math.max(Number.isFinite(existing.lastAt) ? existing.lastAt : now, now)
      existing.firstAt = Math.min(Number.isFinite(existing.firstAt) ? existing.firstAt : now, now)
      if (typeof observation?.tool === 'string' && observation.tool) existing.tool = observation.tool
      if (workspaceRoot) existing.workspaceRoot = workspaceRoot
      if (stat) {
        existing.size = stat.size
        existing.mtimeMs = stat.mtimeMs
      }
      return existing
    }
    const record = {
      id: crypto.randomUUID(),
      filePath,
      fileName: path.basename(filePath),
      sessionId,
      originalSessionId,
      action,
      firstAt: now,
      lastAt: now,
      tool: typeof observation?.tool === 'string' ? observation.tool : '',
      workspaceRoot,
      size: stat ? stat.size : null,
      mtimeMs: stat ? stat.mtimeMs : null,
    }
    this.records.push(record)
    if (this.records.length > MAX_RECORDS) {
      this.records.sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0))
      this.records.length = MAX_RECORDS
    }
    return record
  }

  remove(id) {
    const index = this.records.findIndex((record) => record.id === id)
    if (index < 0) return false
    this.records.splice(index, 1)
    return true
  }

  /** Drop every record for a file inside one attributed conversation. */
  removeByPath(sessionId, filePath) {
    const normalized = normalizeAbsolute(filePath)
    if (!sessionId || !normalized) return false
    const key = recordKey(sessionId, normalized)
    const before = this.records.length
    this.records = this.records.filter((record) => recordKey(record.sessionId, record.filePath) !== key)
    return this.records.length !== before
  }

  save() {
    const directory = path.dirname(this.storePath)
    fs.mkdirSync(directory, { recursive: true })
    const temporary = `${this.storePath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`
    try {
      fs.writeFileSync(temporary, JSON.stringify({ version: STORE_VERSION, records: this.records }), 'utf8')
      fs.renameSync(temporary, this.storePath)
    } catch (error) {
      try {
        if (fs.existsSync(temporary)) fs.unlinkSync(temporary)
      } catch {
        /* Ignore cleanup failure. */
      }
      throw error
    }
    this.loadError = null
  }
}

/**
 * Resolve a file that is safe to unlink: its parent directory (after resolving
 * symlinks/junctions) must be inside the real workspace root.
 * Returns `{ ok:true, candidate }` or `{ ok:false, code }`.
 */
export function locateDeletable(root, filePath) {
  if (typeof root !== 'string' || !root || typeof filePath !== 'string' || !filePath) {
    return { ok: false, code: 'NO_ROOT' }
  }
  let realRoot
  try {
    realRoot = fs.realpathSync(root)
  } catch {
    return { ok: false, code: 'NO_ROOT' }
  }
  const target = path.resolve(filePath)
  let parentReal
  try {
    parentReal = fs.realpathSync(path.dirname(target))
  } catch (error) {
    if (error?.code === 'ENOENT') return { ok: false, code: 'MISSING' }
    return { ok: false, code: 'NO_PARENT' }
  }
  const candidate = path.join(parentReal, path.basename(target))
  const rel = path.relative(realRoot, candidate)
  if (!rel || rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    return { ok: false, code: 'OUTSIDE' }
  }
  let stat
  try {
    stat = fs.lstatSync(candidate)
  } catch (error) {
    if (error?.code === 'ENOENT') return { ok: false, code: 'MISSING' }
    return { ok: false, code: 'STAT_FAILED' }
  }
  if (stat.isDirectory()) return { ok: false, code: 'NOT_A_FILE' }
  if (!stat.isFile() && !stat.isSymbolicLink()) return { ok: false, code: 'NOT_A_FILE' }
  return { ok: true, candidate }
}

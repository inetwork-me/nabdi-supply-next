import 'server-only'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { AsyncLocalStorage } from 'node:async_hooks'

/**
 * JSON file store. One file per collection in data/db (seeded from data/seed/*.json on first read).
 * Data logic lives in src/lib/server/*, never in components.
 * - Writes are atomic (write file.tmp, then rename) and serialised per collection.
 * - The first-read seeding of a collection runs once even under parallel requests.
 * - Reads and writes wait for a running reset.
 * - withStoreLock is all-or-nothing: if its function throws, every collection it wrote is restored.
 */
const DATA_DIR = path.join(process.cwd(), 'data')
const SEED_DIR = path.join(DATA_DIR, 'seed')
const DB_DIR = path.join(DATA_DIR, 'db')
const locks = new Map()
const ensuring = new Map()
let resetting = Promise.resolve()

const fileOf = (collection) => path.join(DB_DIR, `${collection}.json`)

const RETRY = new Set(['EPERM', 'EBUSY', 'EACCES'])
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Write file.tmp then rename over the target. On Windows a rename can fail with EPERM/EBUSY while another reader
 * holds the target open: retry a few times with a short back-off. `ifMissing`: seeding only — if another instance
 * created the file meanwhile, keep theirs.
 */
async function writeAtomic(file, text, { ifMissing = false } = {}) {
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
  await fs.writeFile(tmp, text)
  for (let attempt = 0; ; attempt++) {
    try {
      await fs.rename(tmp, file)
      return
    } catch (e) {
      const exists = await fs.access(file).then(() => true, () => false)
      if (ifMissing && exists) { await fs.rm(tmp, { force: true }); return }
      if (!RETRY.has(e?.code) || attempt >= 6) { await fs.rm(tmp, { force: true }); throw e }
      await pause(15 * (attempt + 1))
    }
  }
}

function ensure(collection) {
  if (!ensuring.has(collection)) {
    const p = (async () => {
      const file = fileOf(collection)
      try {
        await fs.access(file)
      } catch {
        await fs.mkdir(DB_DIR, { recursive: true })
        let seed = '[]' // missing seed → empty list
        try { seed = await fs.readFile(path.join(SEED_DIR, `${collection}.json`), 'utf8') } catch {}
        await writeAtomic(file, seed, { ifMissing: true })
      }
      return file
    })()
    ensuring.set(collection, p)
    p.catch(() => ensuring.delete(collection))
  }
  return ensuring.get(collection)
}

/**
 * Read the file; if it vanished (a reset from another module instance: in dev, pages and route handlers each hold
 * their own copy of this module and its `ensuring` cache), forget the cached seeding and seed again once.
 */
async function readFile(collection) {
  try {
    return await fs.readFile(await ensure(collection), 'utf8')
  } catch (e) {
    if (e?.code !== 'ENOENT') throw e
    ensuring.delete(collection)
    return fs.readFile(await ensure(collection), 'utf8')
  }
}

export async function readCollection(collection) {
  await resetting
  return JSON.parse(await readFile(collection))
}

/** Read-modify-write under a per-collection lock. `fn` gets the rows and returns the new rows. */
export async function updateCollection(collection, fn) {
  await resetting
  const prev = locks.get(collection) ?? Promise.resolve()
  const next = prev.then(async () => {
    const text = await readFile(collection)
    const txn = transaction.getStore()
    if (txn && !txn.has(collection)) txn.set(collection, text)
    const rows = JSON.parse(text)
    const out = await fn(rows)
    await writeAtomic(await ensure(collection), JSON.stringify(out, null, 2))
    return out
  })
  locks.set(collection, next.catch(() => {}))
  return next
}

const LOCK_FILE = path.join(DATA_DIR, '.write.lock')
const LOCK_STALE_MS = 15000
let inProcess = Promise.resolve()
/** Inside withStoreLock: collection → its file text before the first write in this run (for rollback). */
const transaction = new AsyncLocalStorage()

async function acquireFileLock() {
  for (let attempt = 0; ; attempt++) {
    try {
      const h = await fs.open(LOCK_FILE, 'wx')
      await h.writeFile(String(Date.now()))
      await h.close()
      return
    } catch (e) {
      if (e?.code !== 'EEXIST') throw e
      const st = await fs.stat(LOCK_FILE).catch(() => null)
      if (st && Date.now() - st.mtimeMs > LOCK_STALE_MS) { await fs.rm(LOCK_FILE, { force: true }); continue }
      if (attempt > 600) throw Object.assign(new Error('store busy'), { code: 'storeBusy', status: 503 })
      await pause(10 + Math.min(attempt, 20) * 5)
    }
  }
}

/**
 * Run a multi-collection write as one unit: re-read, check, write. Serialised in this process AND across processes
 * / module instances (a lock file next to data/db), so two requests can't both pass a check on the same stock.
 * Everything that checks-then-writes (write-off, add batch, accept a recommendation …) must run inside withStoreLock.
 * `fn` gets no arguments; use readCollection / updateCollection inside it as usual.
 * All or nothing: when `fn` throws (an ActionError after some writes, an I/O error …), every collection it wrote is
 * put back as it was before the run, then the error is passed on.
 */
/** True while running inside withStoreLock (it is not re-entrant: call `…Locked` functions directly there). */
export const inStoreLock = () => transaction.getStore() !== undefined

export function withStoreLock(fn) {
  const run = inProcess.then(async () => {
    await resetting
    await acquireFileLock()
    const before = new Map()
    try {
      return await transaction.run(before, fn)
    } catch (e) {
      for (const [collection, text] of before) {
        await Promise.all([...locks.values()])
        await writeAtomic(fileOf(collection), text).catch((err) => console.error('[store] rollback failed', collection, err))
      }
      throw e
    } finally {
      await fs.rm(LOCK_FILE, { force: true })
    }
  })
  inProcess = run.catch(() => {})
  return run
}

/** Drop the working copy so the next read re-seeds (tests and the dev "reset demo data" route). Waits for pending writes. */
export async function resetStore() {
  const run = async () => {
    await Promise.all([...locks.values()])
    // Windows: a reader can briefly hold a file open (ENOTEMPTY / EBUSY / EPERM on rm) — retry with a short back-off.
    await fs.rm(DB_DIR, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 })
    ensuring.clear()
  }
  const done = resetting.then(run)
  // A failed reset must not poison every later read/write/reset in this instance: the chain always recovers;
  // the caller of this reset still gets the error.
  resetting = done.catch((e) => { ensuring.clear(); console.error('[store] reset failed', e) })
  return done
}

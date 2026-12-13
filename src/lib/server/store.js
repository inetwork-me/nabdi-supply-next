import 'server-only'
import { promises as fs } from 'node:fs'
import path from 'node:path'

/**
 * JSON file store. One file per collection in /data (seeded from /data/seed/*.json on first read).
 * Data logic lives in src/lib/server/*, never in components. Writes are serialised per collection.
 */
const DATA_DIR = path.join(process.cwd(), 'data')
const SEED_DIR = path.join(DATA_DIR, 'seed')
const DB_DIR = path.join(DATA_DIR, 'db')
const locks = new Map()

async function ensure(collection) {
  const file = path.join(DB_DIR, `${collection}.json`)
  try {
    await fs.access(file)
  } catch {
    await fs.mkdir(DB_DIR, { recursive: true })
    let seed = '[]' // missing seed → empty list
    try { seed = await fs.readFile(path.join(SEED_DIR, `${collection}.json`), 'utf8') } catch {}
    await fs.writeFile(file, seed)
  }
  return file
}

export async function readCollection(collection) {
  const file = await ensure(collection)
  return JSON.parse(await fs.readFile(file, 'utf8'))
}

/** Read-modify-write under a per-collection lock. `fn` gets the rows and returns the new rows. */
export async function updateCollection(collection, fn) {
  const prev = locks.get(collection) ?? Promise.resolve()
  const next = prev.then(async () => {
    const file = await ensure(collection)
    const rows = JSON.parse(await fs.readFile(file, 'utf8'))
    const out = await fn(rows)
    await fs.writeFile(file, JSON.stringify(out, null, 2))
    return out
  })
  locks.set(collection, next.catch(() => {}))
  return next
}

/** Drop the working copy so the next read re-seeds (used by tests and the "reset demo data" script). */
export async function resetStore() {
  await fs.rm(DB_DIR, { recursive: true, force: true })
}

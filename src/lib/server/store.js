import 'server-only'
import { promises as fs } from 'node:fs'
import path from 'node:path'

/**
 * JSON file store. One file per collection in data/db (seeded from data/seed/*.json on first read).
 * Data logic lives in src/lib/server/*, never in components.
 * - Writes are atomic (write file.tmp, then rename) and serialised per collection.
 * - The first-read seeding of a collection runs once even under parallel requests.
 * - Reads and writes wait for a running reset.
 */
const DATA_DIR = path.join(process.cwd(), 'data')
const SEED_DIR = path.join(DATA_DIR, 'seed')
const DB_DIR = path.join(DATA_DIR, 'db')
const locks = new Map()
const ensuring = new Map()
let resetting = Promise.resolve()

const fileOf = (collection) => path.join(DB_DIR, `${collection}.json`)

async function writeAtomic(file, text) {
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
  await fs.writeFile(tmp, text)
  await fs.rename(tmp, file)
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
        await writeAtomic(file, seed)
      }
      return file
    })()
    ensuring.set(collection, p)
    p.catch(() => ensuring.delete(collection))
  }
  return ensuring.get(collection)
}

export async function readCollection(collection) {
  await resetting
  const file = await ensure(collection)
  return JSON.parse(await fs.readFile(file, 'utf8'))
}

/** Read-modify-write under a per-collection lock. `fn` gets the rows and returns the new rows. */
export async function updateCollection(collection, fn) {
  await resetting
  const prev = locks.get(collection) ?? Promise.resolve()
  const next = prev.then(async () => {
    const file = await ensure(collection)
    const rows = JSON.parse(await fs.readFile(file, 'utf8'))
    const out = await fn(rows)
    await writeAtomic(file, JSON.stringify(out, null, 2))
    return out
  })
  locks.set(collection, next.catch(() => {}))
  return next
}

/** Drop the working copy so the next read re-seeds (tests and the dev "reset demo data" route). Waits for pending writes. */
export async function resetStore() {
  const run = async () => {
    await Promise.all([...locks.values()])
    await fs.rm(DB_DIR, { recursive: true, force: true })
    ensuring.clear()
  }
  resetting = resetting.then(run)
  return resetting
}

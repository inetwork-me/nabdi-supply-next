/**
 * GitHub Pages build only (scripts/build-pages.mjs puts this file in place of src/lib/server/store.js).
 * The same API as the JSON file store, kept in the visitor's browser instead of data/db:
 *  - seeded from data/seed (bundled), one localStorage entry per collection once it has been written;
 *  - every visitor has their own demo data; it survives reloads; resetStore() puts the seed back;
 *  - a new deploy (another NEXT_PUBLIC_DATA_VERSION) starts from the seed again, so data never outlives its shape;
 *  - withStoreLock runs one unit at a time and is all-or-nothing, like the server one.
 */
import { SEED } from '@/lib/static/seed'

const PREFIX = 'nabdi.supply.db.'
const VERSION_KEY = 'nabdi.supply.dbVersion'
const VERSION = process.env.NEXT_PUBLIC_DATA_VERSION || 'dev'

const cache = new Map() // collection → JSON text
let checked = false

const storage = () => {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

/** v1.6: product images live in IndexedDB (src/lib/client/image-store.js); they go with the data they belong to. */
function clearImages() {
  try {
    if (typeof indexedDB !== 'undefined') indexedDB.deleteDatabase('nabdi-supply-images')
  } catch {
    /* no IndexedDB: nothing stored */
  }
}

function checkVersion() {
  if (checked) return
  checked = true
  const ls = storage()
  if (!ls) return
  if (ls.getItem(VERSION_KEY) !== VERSION) {
    for (const k of Object.keys(ls)) if (k.startsWith(PREFIX)) ls.removeItem(k)
    ls.setItem(VERSION_KEY, VERSION)
    clearImages()
  }
}

function readText(collection) {
  checkVersion()
  if (cache.has(collection)) return cache.get(collection)
  const saved = storage()?.getItem(PREFIX + collection)
  const text = saved ?? (SEED[collection] !== undefined ? JSON.stringify(SEED[collection]) : '[]')
  cache.set(collection, text)
  return text
}

function writeText(collection, text) {
  cache.set(collection, text)
  try {
    storage()?.setItem(PREFIX + collection, text)
  } catch (e) {
    console.error('[store] could not save', collection, e)
  }
}

let resetting = Promise.resolve()
const locks = new Map()

export async function readCollection(collection) {
  await resetting
  return JSON.parse(readText(collection))
}

let txn = null // collection → text before the first write in the running withStoreLock unit

export async function updateCollection(collection, fn) {
  await resetting
  const prev = locks.get(collection) ?? Promise.resolve()
  const next = prev.then(async () => {
    const text = readText(collection)
    if (txn && !txn.has(collection)) txn.set(collection, text)
    const out = await fn(JSON.parse(text))
    writeText(collection, JSON.stringify(out))
    return out
  })
  locks.set(collection, next.catch(() => {}))
  return next
}

let depth = 0
export const inStoreLock = () => depth > 0

let queue = Promise.resolve()
export function withStoreLock(fn) {
  const run = queue.then(async () => {
    await resetting
    const before = new Map()
    txn = before
    depth++
    try {
      return await fn()
    } catch (e) {
      for (const [collection, text] of before) writeText(collection, text)
      throw e
    } finally {
      depth--
      txn = null
    }
  })
  queue = run.catch(() => {})
  return run
}

export async function resetStore() {
  const run = async () => {
    await Promise.all([...locks.values()])
    cache.clear()
    const ls = storage()
    if (ls) for (const k of Object.keys(ls)) if (k.startsWith(PREFIX)) ls.removeItem(k)
    clearImages()
  }
  const done = resetting.then(run)
  resetting = done.catch(() => {})
  return done
}

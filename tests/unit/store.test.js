import { describe, it, expect, vi, beforeAll } from 'vitest'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

vi.mock('server-only', () => ({}))

// The store works on <cwd>/data: point it at a throw-away folder with one seeded collection.
let store
let dir
beforeAll(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'nabdi-store-'))
  await fs.mkdir(path.join(dir, 'data', 'seed'), { recursive: true })
  await fs.writeFile(path.join(dir, 'data', 'seed', 'alpha.json'), JSON.stringify([{ id: 'a', n: 1 }]))
  await fs.writeFile(path.join(dir, 'data', 'seed', 'beta.json'), JSON.stringify([{ id: 'b', n: 1 }]))
  vi.spyOn(process, 'cwd').mockReturnValue(dir)
  store = await import('@/lib/server/store')
})

describe('withStoreLock', () => {
  it('commits every write when the function succeeds', async () => {
    await store.withStoreLock(async () => {
      await store.updateCollection('alpha', (rows) => rows.map((r) => ({ ...r, n: 2 })))
      await store.updateCollection('beta', (rows) => [...rows, { id: 'c', n: 1 }])
    })
    expect(await store.readCollection('alpha')).toEqual([{ id: 'a', n: 2 }])
    expect(await store.readCollection('beta')).toHaveLength(2)
  })

  it('restores every collection it wrote when the function throws midway', async () => {
    const before = [await store.readCollection('alpha'), await store.readCollection('beta')]
    await expect(store.withStoreLock(async () => {
      await store.updateCollection('alpha', (rows) => rows.map((r) => ({ ...r, n: 99 })))
      await store.updateCollection('beta', () => [])
      throw Object.assign(new Error('later step failed'), { code: 'poTransition', status: 409 })
    })).rejects.toThrow('later step failed')
    expect([await store.readCollection('alpha'), await store.readCollection('beta')]).toEqual(before)
  })

  it('writes outside a lock are not rolled back by a later failing lock', async () => {
    await store.updateCollection('alpha', () => [{ id: 'a', n: 5 }])
    await expect(store.withStoreLock(async () => { throw new Error('nothing written') })).rejects.toThrow()
    expect(await store.readCollection('alpha')).toEqual([{ id: 'a', n: 5 }])
  })
})

import { connection } from 'next/server'
import { resetStore } from '@/lib/server/store'

/** POST /api/dev/reset → drops data/db so the next read copies data/seed again. Refused in production. */
export async function POST() {
  await connection()
  if (process.env.NODE_ENV === 'production') return Response.json({ error: 'forbidden' }, { status: 403 })
  await resetStore()
  return Response.json({ ok: true, reset: true })
}

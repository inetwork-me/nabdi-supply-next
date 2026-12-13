import { connection } from 'next/server'
import { readCollection } from '@/lib/server/store'
import { COLLECTIONS } from '@/lib/server/repo'

/** GET /api/health → store status and the seed's app today. */
export async function GET() {
  await connection()
  const [org, settings] = await Promise.all([readCollection('org'), readCollection('settings')])
  return Response.json({
    ok: true, store: org?.id ? 'ready' : 'empty', demo: org?.demo === true, today: settings?.today ?? null, collections: COLLECTIONS.length,
  })
}

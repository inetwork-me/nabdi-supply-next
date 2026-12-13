import { readCollection } from '@/lib/server/store'

export async function GET() {
  const meta = await readCollection('_meta')
  return Response.json({ ok: true, store: Array.isArray(meta) ? 'ready' : 'error' })
}

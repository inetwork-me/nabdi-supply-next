import { readCollection } from '@/lib/server/store'

export async function GET() {
  const org = await readCollection('org')
  return Response.json({ ok: true, store: org?.id ? 'ready' : 'empty' })
}

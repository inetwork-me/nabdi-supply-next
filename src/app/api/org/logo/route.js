import { connection } from 'next/server'
import { readCollection } from '@/lib/server/store'

/**
 * GET /api/org/logo: the company logo (Settings › Company, org.logo data URL) as an image, so pages carry a short URL
 * instead of the data itself (review L6). 404 when there is none. SVGs are served with a CSP that blocks scripts.
 */
export async function GET() {
  await connection()
  const org = await readCollection('org')
  const m = /^data:(image\/(?:png|jpeg|svg\+xml));base64,(.+)$/.exec(String(org?.logo ?? ''))
  if (!m) return new Response(null, { status: 404 })
  return new Response(Buffer.from(m[2], 'base64'), {
    headers: {
      'content-type': m[1],
      'cache-control': 'private, max-age=300',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  })
}

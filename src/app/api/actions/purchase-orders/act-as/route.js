import { connection } from 'next/server'
import { ACT_AS_COOKIE } from '@/lib/server/purchase-orders'
import { readCollection } from '@/lib/server/store'

/**
 * DEV ONLY (404 in production). Act as another seeded user on the Purchase orders pages and actions, to demo the
 * finance manager's second approval without a login:
 *   GET /api/actions/purchase-orders/act-as?user=u-fahad-q[&next=/ar/purchase-orders/approval]  → sets the cookie
 *   GET /api/actions/purchase-orders/act-as                                                     → back to the session user
 * Only the PO module reads the cookie; the shell (sidebar user) keeps showing the session user.
 */
export async function GET(request) {
  await connection()
  if (process.env.NODE_ENV === 'production') return new Response('Not found', { status: 404 })
  const url = new URL(request.url)
  const id = url.searchParams.get('user')
  const nextPath = url.searchParams.get('next')
  const safeNext = nextPath && /^\/(ar|en)\/purchase-orders(\/[\w-]*)*(\?.*)?$/.test(nextPath) ? nextPath : '/ar/purchase-orders/approval'
  const headers = new Headers({ location: new URL(safeNext, url.origin).toString() })
  if (id) {
    const users = await readCollection('users')
    if (!users.some((u) => u.id === id)) return Response.json({ ok: false, error: 'userNotFound' }, { status: 404 })
    headers.append('set-cookie', `${ACT_AS_COOKIE}=${encodeURIComponent(id)}; Path=/; SameSite=Lax; HttpOnly`)
  } else {
    headers.append('set-cookie', `${ACT_AS_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; HttpOnly`)
  }
  return new Response(null, { status: 303, headers })
}

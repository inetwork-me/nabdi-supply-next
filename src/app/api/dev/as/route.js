import { connection } from 'next/server'
import { readCollection, updateCollection } from '@/lib/server/store'

/**
 * POST /api/dev/as { userId } → signs the demo in as another seeded user (settings.currentUserId), so tours and their
 * role filtering can be tried per role (v1.2). Same guard as /api/dev/reset: refused in production, needs `x-dev-reset: 1`.
 */
export async function POST(request) {
  await connection()
  if (process.env.NODE_ENV === 'production') return Response.json({ error: 'forbidden' }, { status: 403 })
  if (request.headers.get('x-dev-reset') !== '1') return Response.json({ error: 'missing x-dev-reset header' }, { status: 400 })
  const body = await request.json().catch(() => ({}))
  const users = await readCollection('users')
  const user = users.find((u) => u.id === body?.userId)
  if (!user) return Response.json({ error: 'userNotFound' }, { status: 404 })
  const branchId = user.branchIds === 'all' || !Array.isArray(user.branchIds) ? user.branchId : user.branchIds.includes(user.branchId) ? user.branchId : user.branchIds[0]
  await updateCollection('settings', (s) => ({ ...s, currentUserId: user.id, ...(branchId ? { currentBranchId: branchId } : {}) }))
  return Response.json({ ok: true, userId: user.id, roleId: user.roleId, branchId })
}

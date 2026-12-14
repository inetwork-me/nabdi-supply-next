import { connection } from 'next/server'
import { action, readJson, ok } from '@/lib/server/http'
import { actionSession } from '@/lib/server/session'
import { withStoreLock } from '@/lib/server/store'
import { voteArticleLocked } from '@/lib/server/help'

/**
 * POST /api/actions/help/feedback { articleId, helpful: boolean } → { ok, articleId, helpful }.
 * One vote per user and article: a second vote replaces the first (decision 70). 404 articleNotFound.
 */
export const POST = action(async (request) => {
  await connection()
  const [body, bad] = await readJson(request)
  if (bad) return bad
  const { user } = await actionSession('help')
  const row = await withStoreLock(() => voteArticleLocked({ articleId: body.articleId, helpful: body.helpful, userId: user.id }))
  return ok({ articleId: row.articleId, helpful: row.helpful })
})

import 'server-only'
import { readCollection } from '@/lib/server/store'
import { lastRunAt } from '@/lib/domain/assistant-view'
import { formatTime } from '@/lib/format'

/** "Last updated" time for the Error state: the newest card's createdAt, or null when even that can't be read. */
export async function readLastRun(locale) {
  try {
    const at = lastRunAt(await readCollection('recommendations'))
    return at ? formatTime(at, locale) : null
  } catch {
    return null
  }
}

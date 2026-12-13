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

const STATES = new Set(['loading', 'empty', 'error'])

/** Dev-only state preview (?state=loading|empty|error), as the Dashboard has, so the Figma state frames can be checked. */
export function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  return STATES.has(sp?.state) ? sp.state : null
}

/** A table tab's data with no rows (the Empty preview). */
export const emptyPage = (data) => ({ ...data, rows: [], total: 0, page: 1, pageCount: 1, from: 0, to: 0 })

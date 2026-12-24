'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'

/**
 * Filters, search and page live in the URL (conventions). set({ key: value|null }, { keep }) replaces the query, keeping
 * the locale. 'all' is dropped (it's the default) unless the key is in `keep`: History's period defaults to 30 days, so
 * «كل الفترات» has to stay in the URL.
 */
export function useUrlState() {
  const sp = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const get = useCallback((k, fallback = '') => sp.get(k) ?? fallback, [sp])
  const set = useCallback((updates, { keep = [] } = {}) => {
    const q = Object.fromEntries(sp.entries())
    for (const [k, v] of Object.entries(updates)) {
      if (v == null || v === '' || (v === 'all' && !keep.includes(k))) delete q[k]
      else q[k] = String(v)
    }
    router.replace({ pathname, query: q }, { scroll: false })
  }, [sp, pathname, router])
  return { get, set, sp }
}

/** Search box state, pushed to `?q=` after a short pause (and page reset). */
export function useDebouncedQuery(urlState, key = 'q', extra = { page: null }) {
  const { get, set } = urlState
  const [value, setValue] = useState(get(key))
  const timer = useRef(null)
  const latest = useRef(extra)
  useEffect(() => { latest.current = extra })
  const onChange = useCallback((e) => {
    const v = e.target.value
    setValue(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => set({ [key]: v.trim() || null, ...latest.current }), 300)
  }, [key, set])
  useEffect(() => () => clearTimeout(timer.current), [])
  return { value, onChange, setValue }
}

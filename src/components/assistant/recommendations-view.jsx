'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { StatCard } from '@/components/nabdi/stat-card'
import { AssistantFilterBar } from './assistant-filter-bar'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { Empty } from '@/components/ui/empty'
import { formatAmount } from '@/lib/money'
import { REC_MORE, REC_PAGE, TYPE_GROUPS, normalizeTypeGroup, typeGroup } from '@/lib/domain/assistant-view'
import { RecommendationCard } from './recommendation-card'
import { MathSheet } from './math-sheet'
import { EditDialog } from './edit-dialog'
import { DismissDialog } from './dismiss-dialog'
import { RecommendationsEmpty } from './states'
import { useAssistantFmt } from './use-assistant-fmt'
import { useRecActions } from './use-rec-actions'
import { useDebouncedQuery, useUrlState } from './use-url-state'

/**
 * Recommendations tab (map 4.2): stats · Filter Bar · type pills · 2-column card grid (equal-height rows) · load more.
 * Overlays (Math sheet, Edit, Dismiss) are client state on top of the page. Deep link: `?rec=<id>&open=math|edit|dismiss`
 * opens that card's sheet or dialog (when the card is in the filtered list); closing clears both params (router.replace).
 * `?type=` takes all | list | reorder | nearExpiry, and near-expiry as an alias of nearExpiry.
 */
const OVERLAYS = ['math', 'edit', 'dismiss']

export function RecommendationsView({ items, counts, total, stats, branches, market, today, anyOpen }) {
  const url = useUrlState()
  const f = useAssistantFmt({ today, market })
  const t = f.t
  const search = useDebouncedQuery(url, 'q', {})
  const type = normalizeTypeGroup(url.get('type', 'all'))
  const branch = url.get('branch', 'all')
  const confidence = url.get('confidence', 'all')
  const filterKey = `${url.get('q')}|${type}|${branch}|${confidence}`
  const [paging, setPaging] = useState({ key: filterKey, shown: REC_PAGE })
  const shown = paging.key === filterKey ? paging.shown : REC_PAGE
  const [removed, setRemoved] = useState(() => new Set())
  const deepRec = url.get('rec')
  const deepOpen = url.get('open')
  const deepKey = deepRec && OVERLAYS.includes(deepOpen) ? `${deepOpen}:${deepRec}` : null
  const [overlay, setOverlay] = useState(() => (deepKey ? { kind: deepOpen, id: deepRec } : null)) // { kind: 'math'|'edit'|'dismiss', id }
  const [seenDeep, setSeenDeep] = useState(deepKey)
  if (deepKey !== seenDeep) {
    // A new deep link arrived while the page stayed mounted (client navigation): open what it names.
    setSeenDeep(deepKey)
    if (deepKey) setOverlay({ kind: deepOpen, id: deepRec })
  }
  const closeOverlay = () => {
    setOverlay(null)
    if (deepRec || deepOpen) url.set({ rec: null, open: null })
  }
  const { accept, edit, dismiss, busyId } = useRecActions(f, { onDone: (id) => { setRemoved((s) => new Set(s).add(id)); closeOverlay() } })

  const visible = useMemo(() => items.filter((r) => !removed.has(r.id)), [items, removed])
  const gone = items.length - visible.length
  const totalNow = total - gone
  const list = visible.slice(0, shown)
  const current = overlay ? items.find((r) => r.id === overlay.id) : null
  const close = (open) => { if (!open) closeOverlay() }

  if (!anyOpen) return <RecommendationsEmpty />

  const branchOptions = [{ value: 'all', label: t('filters.allBranches') }, ...branches.map((b) => ({ value: b.id, label: f.branchName(b) }))]
  const confOptions = [{ value: 'all', label: t('filters.allConfidence') }, ...['high', 'medium', 'low'].map((c) => ({ value: c, label: t(`confidence.${c}`) }))]
  const goneIn = (g) => items.filter((r) => removed.has(r.id) && (g === 'all' || typeGroup(r.type) === g)).length
  const pillCount = (g) => Math.max(0, counts[g] - (type === 'all' || g === 'all' || g === type ? goneIn(g) : 0))
  const clear = () => { search.setValue(''); url.set({ q: null, branch: null, confidence: null, type: null }) }
  const chips = [
    branch !== 'all' && { key: 'branch', label: branchOptions.find((o) => o.value === branch)?.label ?? branch, onRemove: () => url.set({ branch: null }) },
    confidence !== 'all' && { key: 'confidence', label: `${t('confidence.label')}: ${t(`confidence.${confidence}`)}`, onRemove: () => url.set({ confidence: null }) },
  ].filter(Boolean)

  const signed = (n) => (n == null ? null : f.signedPct(n))
  const trendOf = (n) => (n == null ? 'neutral' : n > 0 ? 'up' : n < 0 ? 'down' : 'neutral')

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="grid grid-cols-2 items-stretch gap-4 lg:grid-cols-4 lg:gap-6" data-tour="assist-stats">
        <StatCard label={t('stats.open')} icon="box" value={f.num(stats.open - gone, 0)} delta={stats.newToday ? `+${f.num(stats.newToday, 0)}` : null} trend="up" caption={t('stats.openNewToday', { count: f.num(stats.newToday, 0) })} />
        <StatCard label={t('stats.expectedProfit')} icon="money" value={formatAmount(stats.expectedProfitHalalas, { decimals: false })} trend="neutral" caption={t('stats.expectedProfitCaption')} />
        <StatCard label={t('stats.avoidableLoss')} icon="shield-tick" value={formatAmount(stats.avoidableLossHalalas, { decimals: false })} delta={t('stats.avoidableLossBadge', { count: stats.nearExpiryBatches, n: f.num(stats.nearExpiryBatches, 0) })} trend="neutral" caption={t('stats.avoidableLossCaption')} />
        <StatCard label={t('stats.acceptance')} icon="tick-circle" value={stats.acceptancePct == null ? '—' : f.pct(stats.acceptancePct)} delta={signed(stats.acceptanceDeltaPct)} trend={trendOf(stats.acceptanceDeltaPct)} caption={t('stats.acceptanceCaption')} />
      </div>

      <AssistantFilterBar
        search={{ value: search.value, onChange: search.onChange, placeholder: t('filters.search') }}
        controls={[
          <ResponsiveSelect key="b" value={branch} onValueChange={(v) => url.set({ branch: v })} options={branchOptions} aria-label={t('filters.branch')} title={t('filters.branch')} />,
          <ResponsiveSelect key="c" data-tour="assist-filter-confidence" value={confidence} onValueChange={(v) => url.set({ confidence: v })} options={confOptions} aria-label={t('filters.confidence')} title={t('filters.confidence')} />,
        ]}
        slotClassNames={['w-[180px]', 'w-[160px]']}
        onReset={clear}
        results={t('filters.results', { count: totalNow, n: f.num(totalNow, 0) })}
        chips={chips}
      />

      <Tabs value={type} onValueChange={(v) => url.set({ type: v })}>
        <TabsList variant="pill" aria-label={t('filters.typeLabel')} data-tour="assist-types">
          {TYPE_GROUPS.map((g) => (
            <TabsTrigger key={g} value={g} data-tour={g === 'list' ? 'assist-type-list' : g === 'reorder' ? 'assist-type-reorder' : g === 'nearExpiry' ? 'assist-type-near-expiry' : undefined}>{t(`types.${g}`, { count: f.num(pillCount(g), 0) })}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {list.length === 0 ? (
        <div className="rounded-xl border border-border bg-card shadow-sm">
          <Empty icon="search-status" title={t('empty.filtered')} action={<Button variant="outline" onClick={clear} data-tour="assist-clear">{t('filters.clear')}</Button>} />
        </div>
      ) : (
        <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-6">
          {list.map((r) => (
            <RecommendationCard
              key={r.id}
              rec={r}
              f={f}
              busy={busyId === r.id}
              onPrimary={() => accept(r)}
              onEdit={() => setOverlay({ kind: 'edit', id: r.id })}
              onDismiss={() => setOverlay({ kind: 'dismiss', id: r.id })}
              onMath={() => setOverlay({ kind: 'math', id: r.id })}
            />
          ))}
        </div>
      )}

      {visible.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="type-body-sm text-muted-foreground">{t('list.showing', { shown: f.num(list.length, 0), total: f.num(totalNow, 0) })}</span>
          {list.length < visible.length && (
            <Button variant="outline" data-tour="assist-more" onClick={() => setPaging({ key: filterKey, shown: shown + REC_MORE })}>
              {t('list.more', { count: f.num(Math.min(REC_MORE, visible.length - list.length), 0) })}
            </Button>
          )}
        </div>
      )}

      <MathSheet
        open={overlay?.kind === 'math' && !!current}
        onOpenChange={close}
        rec={current}
        market={market}
        f={f}
        busy={busyId === current?.id}
        onEdit={() => setOverlay({ kind: 'edit', id: current.id })}
        onPrimary={() => accept(current)}
      />
      <EditDialog rec={overlay?.kind === 'edit' ? current : null} open={overlay?.kind === 'edit' && !!current} onOpenChange={close} f={f} busy={busyId === current?.id} onSubmit={(v) => edit(current, v)} />
      <DismissDialog rec={overlay?.kind === 'dismiss' ? current : null} open={overlay?.kind === 'dismiss' && !!current} onOpenChange={close} f={f} busy={busyId === current?.id} onSubmit={(reason) => dismiss(current, reason)} />
    </div>
  )
}

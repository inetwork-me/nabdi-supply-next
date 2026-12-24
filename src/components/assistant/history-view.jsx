'use client'

import { useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Empty } from '@/components/ui/empty'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { AssistantFilterBar } from './assistant-filter-bar'
import { Pager } from '@/components/nabdi/pager'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { Link } from '@/i18n/navigation'
import { OUTCOMES, PERIODS } from '@/lib/domain/assistant-view'
import { dateTwin, formatTime } from '@/lib/format'
import { ltr } from '@/lib/domain/ids'
import { MathSheet } from './math-sheet'
import { isolateLtr, useAssistantFmt } from './use-assistant-fmt'
import { useDebouncedQuery, useUrlState } from './use-url-state'

const OUTCOME_BADGE = { accepted: 'success', edited: 'info', dismissed: 'secondary', expired: 'outline' }

/**
 * History tab (map 4.8): Filter Bar (search · branch · period Select · outcome) · table card (8 rows) · pagination.
 * "Who and what" uses neutral wording (no gendered verbs: users have no gender field).
 * Period is a DS ResponsiveSelect of presets (lead decision; Figma drew a Date Field). Row → read-only math.
 */
export function HistoryView({ rows, total, page, pageCount, from, to, branches, market, today }) {
  const url = useUrlState()
  const router = useRouter()
  const f = useAssistantFmt({ today, market })
  const t = f.t
  const search = useDebouncedQuery(url)
  const branch = url.get('branch', 'all')
  const outcome = url.get('outcome', 'all')
  const period = url.get('period', '30d')
  const [mathId, setMathId] = useState(null)
  const current = mathId ? rows.find((r) => r.id === mathId) : null
  // v1.5 tours: the first row on this page whose decision made a quote request.
  const rfqRow = rows.find((r) => r.outcome?.rfqId)

  const branchOptions = [{ value: 'all', label: t('filters.allBranches') }, ...branches.map((b) => ({ value: b.id, label: f.branchName(b) }))]
  const periodOptions = PERIODS.map((p) => ({ value: p, label: t(`history.period.${p}`) }))
  const outcomeOptions = [{ value: 'all', label: t('history.allOutcomes') }, ...OUTCOMES.map((o) => ({ value: o, label: t(`history.outcome.${o}`) }))]
  const chips = [
    branch !== 'all' && { key: 'branch', label: branchOptions.find((o) => o.value === branch)?.label ?? branch, onRemove: () => url.set({ branch: null, page: null }) },
    outcome !== 'all' && { key: 'outcome', label: t(`history.outcome.${outcome}`), onRemove: () => url.set({ outcome: null, page: null }) },
  ].filter(Boolean)
  const clear = () => { search.setValue(''); url.set({ q: null, branch: null, outcome: null, period: null, page: null }) }

  const caption = (r) => [f.branchName(r.branch), r.batchId ? ltr(r.batchId) : f.name(r.product)].filter(Boolean).join(' · ')
  const who = (r) => (r.decidedBy ? f.name({ name: r.decidedByName }) : t('history.actor.assistant'))
  const did = (r) => (r.status === 'edited' ? t('history.did.edited', { qty: f.num(r.outcome?.editedQty ?? r.action?.qty, 0) }) : t(`history.did.${r.status}`))
  const impact = (r) => {
    const o = r.outcome ?? {}
    if (o.rfqId) return <Link href="/rfq" className="type-body-sm text-foreground underline-offset-4 hover:underline"><bdi dir="ltr" className="whitespace-nowrap">{o.rfqId}</bdi></Link>
    if (o.profitHalalas) return <span className={cn('type-body-sm tabular-nums', o.profitHalalas < 0 ? 'text-destructive' : 'text-success')}><bdi>{f.whole(o.profitHalalas, { sign: 'always' })}</bdi></span>
    return <span className="type-body-sm text-muted-foreground">—</span>
  }

  const columns = [
    { key: 'rec', header: t('history.col.recommendation'), mobile: 'title', cell: (r) => <TwoLine value={isolateLtr(f.locale === 'ar' ? r.title?.ar : r.title?.en)} caption={caption(r)} /> },
    { key: 'who', header: t('history.col.who'), width: 200, hideBelow: 'lg', mobile: 'meta', cell: (r) => <TwoLine value={who(r)} caption={did(r)} /> },
    { key: 'date', header: t('history.col.date'), width: 170, hideBelow: 'lg', cell: (r) => <TwoLine value={dateTwin(r.decidedAt, f.locale).hijri} caption={formatTime(r.decidedAt, f.locale)} /> },
    { key: 'outcome', header: t('history.col.outcome'), width: 130, mobile: 'status', cell: (r) => <Badge variant={OUTCOME_BADGE[r.status]} tone="soft">{t(`history.outcome.${r.status}`)}</Badge> },
    { key: 'impact', header: t('history.col.impact'), width: 120, mobile: 'amount', cell: impact },
  ]

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <AssistantFilterBar
        search={{ value: search.value, onChange: search.onChange, placeholder: t('history.search') }}
        controls={[
          <ResponsiveSelect key="b" value={branch} onValueChange={(v) => url.set({ branch: v, page: null })} options={branchOptions} aria-label={t('filters.branch')} title={t('filters.branch')} />,
          <ResponsiveSelect key="p" data-tour="assist-history-period" value={period} onValueChange={(v) => url.set({ period: v === '30d' ? null : v, page: null }, { keep: ['period'] })} options={periodOptions} aria-label={t('history.periodLabel')} title={t('history.periodLabel')} />,
          <ResponsiveSelect key="o" data-tour="assist-history-outcome" value={outcome} onValueChange={(v) => url.set({ outcome: v, page: null })} options={outcomeOptions} aria-label={t('history.outcomeLabel')} title={t('history.outcomeLabel')} />,
        ]}
        slotClassNames={['w-[180px]', 'w-[200px]', 'w-[160px]']}
        onReset={clear}
        results={t('history.results', { count: total, n: f.num(total, 0) })}
        chips={chips}
      />

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm md:p-6" data-tour="assist-history-table">
        <DataTable
          columns={columns}
          rows={rows}
          caption={t('tabs.history')}
          onRowClick={(r) => setMathId(r.id)}
          rowTour={(r, i) => (i === 0 ? 'assist-history-newest' : r === rfqRow ? 'assist-history-rfq' : undefined)}
          empty={<Empty icon="search-status" title={t('history.empty')} />}
          rowActions={(r) => (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t('history.menu.label', { name: f.locale === 'ar' ? r.title?.ar : r.title?.en })}>
                  <Icon name="more" size={16} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={() => setMathId(r.id)}>
                  <Icon name="chart" size={16} />{t('history.menu.math')}
                </DropdownMenuItem>
                {r.outcome?.rfqId && (
                  <DropdownMenuItem onSelect={() => router.push(`/rfq/${r.outcome.rfqId}`)} data-tour="assist-history-open-rfq">
                    <Icon name="document-text" size={16} />{t('history.menu.rfq')}
                  </DropdownMenuItem>
                )}
                {r.outcome?.listingId && (
                  <DropdownMenuItem onSelect={() => router.push(`/listings/${encodeURIComponent(r.outcome.listingId)}`)}>
                    <Icon name="shop" size={16} />{t('history.menu.listing')}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        />
        {total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="type-body-sm text-muted-foreground">{t('history.showing', { from: f.num(from, 0), to: f.num(to, 0), total: f.num(total, 0) })}</span>
            <Pager page={page} pageCount={pageCount} onPageChange={(p) => url.set({ page: p === 1 ? null : p })} />
          </div>
        )}
      </div>

      <MathSheet open={!!current} onOpenChange={(o) => { if (!o) setMathId(null) }} rec={current} market={market} f={f} readOnly />
    </div>
  )
}

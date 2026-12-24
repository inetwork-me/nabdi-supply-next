'use client'

import { useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Empty } from '@/components/ui/empty'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { AssistantFilterBar } from './assistant-filter-bar'
import { Pager } from '@/components/nabdi/pager'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { ANALYSIS_STATUSES } from '@/lib/domain/assistant-view'
import { ltr } from '@/lib/domain/ids'
import { MathSheet } from './math-sheet'
import { EditDialog } from './edit-dialog'
import { useAssistantFmt } from './use-assistant-fmt'
import { useRecActions } from './use-rec-actions'
import { useDebouncedQuery, useUrlState } from './use-url-state'

const STATUS_BADGE = { surplus: 'primary', short: 'destructive', nearExpiry: 'warning', balanced: 'success' }
const REC_TINT = { list: 'text-primary', reorder: 'text-destructive', 'drop-price': 'text-warning-soft-foreground', 'sell-first': 'text-warning-soft-foreground', 'write-off': 'text-destructive' }

/** Product analysis tab (map 4.7): Info alert · Filter Bar · table card (10 rows) · footer with pagination. */
export function AnalysisView({ rows, total, page, pageCount, from, to, branches, thresholds, market, today }) {
  const url = useUrlState()
  const router = useRouter()
  const f = useAssistantFmt({ today, market })
  const t = f.t
  const search = useDebouncedQuery(url)
  const branch = url.get('branch', 'all')
  const status = url.get('status', 'all')
  const [overlay, setOverlay] = useState(null) // { kind: 'math'|'edit', id }
  const { accept, edit, busyId } = useRecActions(f, { onDone: () => setOverlay(null) })
  const row = overlay ? rows.find((r) => r.id === overlay.id) : null
  const close = (open) => { if (!open) setOverlay(null) }

  const branchOptions = [{ value: 'all', label: t('filters.allBranches') }, ...branches.map((b) => ({ value: b.id, label: f.branchName(b) }))]
  const statusOptions = [{ value: 'all', label: t('analysis.allStatuses') }, ...ANALYSIS_STATUSES.map((s) => ({ value: s, label: t(`analysis.status.${s}`) }))]
  const chips = [
    branch !== 'all' && { key: 'branch', label: branchOptions.find((o) => o.value === branch)?.label ?? branch, onRemove: () => url.set({ branch: null, page: null }) },
    status !== 'all' && { key: 'status', label: t(`analysis.status.${status}`), onRemove: () => url.set({ status: null, page: null }) },
  ].filter(Boolean)
  const clear = () => { search.setValue(''); url.set({ q: null, branch: null, status: null, page: null }) }

  const recText = (r) => {
    if (!r.rec) return <span className="type-body-sm text-muted-foreground">{t('analysis.rec.none')}</span>
    const label = t(`analysis.rec.${r.rec.type}`, { qty: f.num(r.recQty ?? 0, 0), pct: f.pct(r.rec.action?.discountPct ?? 0) })
    return <span className={cn('type-body-sm', REC_TINT[r.rec.type])}>{label}</span>
  }

  const columns = [
    { key: 'product', header: t('analysis.col.product'), mobile: 'title', cell: (r) => <TwoLine value={f.name(r.product)} caption={<>{ltr(r.product.code)} · {f.qty(r.stock, r.product)}</>} /> },
    { key: 'daily', header: t('analysis.col.daily'), width: 200, hideBelow: 'lg', cell: (r) => <TwoLine value={f.qty(r.avgDaily30, r.product)} caption={r.avgDaily90 != null ? t('analysis.daily90', { value: f.num(r.avgDaily90) }) : null} /> },
    { key: 'cover', header: t('analysis.col.cover'), width: 170, mobile: 'meta', cell: (r) => <TwoLine value={r.coverDays == null ? '—' : f.days(r.coverDays)} caption={t('analysis.target', { days: f.num(r.targetCoverDays, 0) })} /> },
    { key: 'status', header: t('analysis.col.status'), width: 130, hideBelow: 'lg', mobile: 'status', cell: (r) => <Badge variant={STATUS_BADGE[r.status]} tone="soft">{t(`analysis.status.${r.status}`)}</Badge> },
    { key: 'rec', header: t('analysis.col.recommendation'), width: 120, mobile: 'amount', cell: recText },
  ]

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <Alert variant="info" data-tour="assist-analysis-alert">
        <AlertTitle>{t('analysis.alertTitle')}</AlertTitle>
        <AlertDescription>{t('analysis.alertBody', { target: f.num(thresholds.targetCoverDays ?? 30, 0), safety: f.num(thresholds.safetyStockDays ?? 7, 0) })}</AlertDescription>
      </Alert>

      <AssistantFilterBar
        search={{ value: search.value, onChange: search.onChange, placeholder: t('analysis.search') }}
        controls={[
          <ResponsiveSelect key="b" value={branch} onValueChange={(v) => url.set({ branch: v, page: null })} options={branchOptions} aria-label={t('filters.branch')} title={t('filters.branch')} />,
          <ResponsiveSelect key="s" data-tour="assist-analysis-status" value={status} onValueChange={(v) => url.set({ status: v, page: null })} options={statusOptions} aria-label={t('analysis.statusLabel')} title={t('analysis.statusLabel')} />,
        ]}
        slotClassNames={['w-[180px]', 'w-[160px]']}
        onReset={clear}
        results={t('analysis.results', { count: total, n: f.num(total, 0) })}
        chips={chips}
      />

      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm md:p-6" data-tour="assist-analysis-table">
        <DataTable
          columns={columns}
          rows={rows}
          caption={t('tabs.analysis')}
          onRowClick={(r) => setOverlay({ kind: 'math', id: r.id })}
          rowTour={(r, i) => (i === 0 ? 'assist-analysis-row' : undefined)}
          empty={<Empty icon="search-status" title={t('analysis.empty')} />}
          rowActions={(r) => (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t('analysis.menu.label', { name: f.name(r.product) })}>
                  <Icon name="more" size={16} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={() => setOverlay({ kind: 'math', id: r.id })}>
                  <Icon name="chart" size={16} />{t('analysis.menu.math')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push(`/stock/products/${r.product.id}`)} data-tour="assist-analysis-open-product">
                  <Icon name="box" size={16} />{t('analysis.menu.product')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        />
        {total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="type-body-sm text-muted-foreground">{t('analysis.showing', { from: f.num(from, 0), to: f.num(to, 0), total: f.num(total, 0) })}</span>
            <Pager page={page} pageCount={pageCount} onPageChange={(p) => url.set({ page: p === 1 ? null : p })} />
          </div>
        )}
      </div>

      <MathSheet
        open={overlay?.kind === 'math' && !!row}
        onOpenChange={close}
        rec={row?.rec ?? null}
        row={row}
        market={market}
        f={f}
        busy={busyId === row?.rec?.id}
        onEdit={() => setOverlay({ kind: 'edit', id: row.id })}
        onPrimary={() => accept(row.rec)}
      />
      <EditDialog rec={overlay?.kind === 'edit' ? row?.rec : null} open={overlay?.kind === 'edit' && !!row?.rec} onOpenChange={close} f={f} busy={busyId === row?.rec?.id} onSubmit={(v) => edit(row.rec, v)} />
    </div>
  )
}

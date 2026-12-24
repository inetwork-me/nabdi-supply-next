'use client'

// Reports Filter Bar (map §3.0): Search · Branch · Period (Select presets; «فترة تحددها» opens a From / To dialog with
// the DS Date Fields, DS gap 2) · View / Sort Select · Clear · results. Desktop bar ≥1024, Mobile bar below.
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { DateField } from '@/components/nabdi/date-field'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { PERIOD_OPTIONS } from '@/lib/domain/reports-view'
import { periodLabel } from './use-reports'

/** Search field state that commits to the URL 300 ms after typing stops. */
function useDebouncedSearch(value, commit) {
  const [text, setText] = React.useState(value ?? '')
  const [seen, setSeen] = React.useState(value ?? '')
  if ((value ?? '') !== seen) {
    setSeen(value ?? '')
    setText(value ?? '')
  }
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const onChange = (e) => {
    const v = typeof e === 'string' ? e : (e?.target?.value ?? '')
    setText(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => commit(v.trim()), 300)
  }
  return { value: text, onChange }
}

/** The From / To range for «فترة تحددها». */
export function PeriodDialog({ open, onOpenChange, initial, today, onApply, f }) {
  const { t } = f
  const [from, setFrom] = React.useState(initial.from)
  const [to, setTo] = React.useState(initial.to)
  const [seen, setSeen] = React.useState(open)
  if (seen !== open) {
    setSeen(open)
    if (open) {
      setFrom(initial.from)
      setTo(initial.to)
    }
  }
  const error = from && to && to < from ? t('errors.periodInvalid') : to && to > today ? t('errors.periodInFuture') : null
  return (
    <ResponsiveDialog kind="dialog" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('filters.customTitle_proposed')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('filters.customDescription_proposed')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="rp-from">{t('export.from')}</FieldLabel>
              <DateField id="rp-from" data-tour="rep-custom-from" value={from} onChange={setFrom} today={today} maxDate={today} aria-label={t('export.from')} />
            </Field>
            <Field>
              <FieldLabel htmlFor="rp-to">{t('export.to')}</FieldLabel>
              <DateField id="rp-to" data-tour="rep-custom-to" value={to} onChange={setTo} today={today} maxDate={today} minDate={from} invalid={!!error} aria-label={t('export.to')} />
            </Field>
          </div>
          {error && (
            <p role="alert" className="type-body-sm text-destructive">
              {error}
            </p>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('actions.cancel')}
          </Button>
          <Button type="button" disabled={!from || !to || !!error} onClick={() => onApply({ from, to })} data-tour="rep-custom-apply">
            {t('actions.apply_proposed')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/**
 * tab: 'pnl' | 'ageing' | 'expiry'. third = { key: 'view'|'sort', value, options:[{value,label}] }.
 * data = { branches, period, window, today }.
 */
export function ReportFilters({ data, f, query, third, results }) {
  const { t } = f
  const q = query.get('q')
  const search = useDebouncedSearch(q, (v) => query.set({ q: v }))
  const [customOpen, setCustomOpen] = React.useState(false)
  const periodOptions = PERIOD_OPTIONS.map((p) => ({
    value: p,
    label: p !== 'custom' ? periodLabel(f, p, data.window) : data.period === 'custom' ? periodLabel(f, 'custom', data.window) : t('filters.period.custom_proposed'),
  }))
  const onPeriod = (v) => {
    if (v === 'custom') setCustomOpen(true)
    else query.set({ period: v, from: null, to: null })
  }
  const filterProps = {
    search: { ...search, placeholder: t('filters.search'), shortcut: true },
    controls: [
      <ResponsiveSelect
        key="b" aria-label={t('export.branch')} title={t('export.branch')} value={query.get('branch')} onValueChange={(v) => query.set({ branch: v })}
        options={[{ value: 'all', label: t('filters.allBranches') }, ...data.branches.map((b) => ({ value: b.id, label: f.pick(b.name) }))]}
      />,
      <ResponsiveSelect
        key="p" data-tour="rep-period" aria-label={t('filters.periodLabel_proposed')} title={t('filters.periodLabel_proposed')} value={data.period} onValueChange={onPeriod}
        options={periodOptions}
      />,
      third && (
        <ResponsiveSelect
          key="v" data-tour="rep-view" aria-label={t(third.key === 'view' ? 'filters.viewLabel_proposed' : 'filters.sortLabel_proposed')}
          title={t(third.key === 'view' ? 'filters.viewLabel_proposed' : 'filters.sortLabel_proposed')}
          value={third.value} onValueChange={(v) => query.set({ [third.key]: v })} options={third.options}
        />
      ),
    ].filter(Boolean),
    slotClassNames: ['w-[180px]', 'w-[200px]', 'w-[160px]'],
    onReset: () => query.clear(),
    results,
  }
  return (
    <>
      {/* v1.2 tours: one box around both bars (only one shows), so the pair adds no extra gap */}
      <div data-tour="rep-filters">
        <FilterBar mode="desktop" className="max-lg:hidden" {...filterProps} />
        <FilterBar mode="mobile" className="lg:hidden" {...filterProps} />
      </div>
      <PeriodDialog
        open={customOpen} onOpenChange={setCustomOpen} initial={data.window} today={data.today} f={f}
        onApply={({ from, to }) => {
          setCustomOpen(false)
          query.set({ period: 'custom', from, to })
        }}
      />
    </>
  )
}

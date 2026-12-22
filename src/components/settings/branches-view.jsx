'use client'

// Branches (map §2.2, Figma 147:2030 · 768 147:2657 · EN 151:8501): «فروعك» table (row → modules card `?branch=`, ⋯ menu
// `_proposed`) + «وحدات <branch>» card: switches save at once (POST settings/branch-modules → Saved toast) + Info alert.
// Header «أضف فرع» opens the `_proposed` Add branch sheet (`?sheet=branch`).
import * as React from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { GROUP_KEYS, STATUS_TONE } from '@/lib/domain/settings-view'
import { AddBranchSheet } from './add-branch-sheet'
import { RowMenu, SettingsCard } from './parts'
import { SettingsFrame } from './settings-frame'
import { useSettingsAction, useSettingsFormat, useSettingsQuery, useToast } from './use-settings'

/** Card row copy keys per group (Figma rows + the three `_proposed` ones). */
const ROW_COPY = {
  buying: ['buying', 'buyingHint'],
  selling: ['selling', 'sellingHint'],
  assistant: ['assistant', 'assistantHint'],
  invoices: ['invoices_proposed', 'invoicesHint_proposed'],
  reports: ['reports_proposed', 'reportsHint_proposed'],
  providers: ['providers_proposed', 'providersHint_proposed'],
}

export function BranchesView({ data }) {
  const f = useSettingsFormat()
  const { t } = f
  const query = useSettingsQuery()
  const sheetOpen = query.sp.get('sheet') === 'branch'
  const selectBranch = (id) => {
    query.set({ branch: id })
    requestAnimationFrame(() => document.getElementById('branch-modules')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
  }

  const modulesLine = (s) => {
    if (s.line === 'allOn') return t('branches.modules.allOn')
    if (s.line === 'offCount') return t('branches.modules.offCount_proposed', { count: s.off.length })
    const g = s.line.split('.')[1]
    if (g === 'selling') return t('branches.modules.offLine.selling')
    if (g === 'buying' || g === 'assistant') return t(`branches.modules.offLine.${g}_proposed`)
    return t('branches.modules.offLine.other_proposed', { module: t(`branches.modulesCard.${g}_proposed`) })
  }
  const modulesCount = (s) => (s.on === s.total ? t('branches.modules.count', { count: s.total }) : t('branches.modules.onOf', { on: s.on, total: s.total }))
  const statusText = (st) => t(`branches.status.${st === 'sellingOnly' || st === 'paused' ? `${st}_proposed` : st}`)

  const columns = [
    { key: 'branch', header: t('branches.cols.branch'), mobile: 'title', cell: (r) => <TwoLine value={f.pick(r.shortName)} caption={f.pick(r.area)} /> },
    {
      key: 'manager', header: t('branches.cols.managerUsers'), hideBelow: 'lg',
      cell: (r) => <TwoLine className="[&>span:first-child]:type-body-sm" value={r.managerName ? f.pick(r.managerName) : '—'} caption={t('branches.users', { count: r.usersCount })} />,
    },
    { key: 'modules', header: t('branches.cols.modules'), hideBelow: 'lg', cell: (r) => <TwoLine className="[&>span:first-child]:type-body-sm" value={modulesLine(r.summary)} caption={modulesCount(r.summary)} /> },
    { key: 'status', header: t('branches.cols.status'), mobile: 'status', width: 130, cell: (r) => <Badge variant={STATUS_TONE[r.status]} tone="soft">{statusText(r.status)}</Badge> },
    {
      key: 'value', header: t('branches.cols.stockValue'), mobile: 'amount', width: 150,
      cell: (r) => <span className="whitespace-nowrap type-price text-foreground"><bdi>{f.money(r.stockValueHalalas)}</bdi></span>,
    },
  ]

  return (
    <SettingsFrame section="branches" primary={{ label: t('actions.addBranch'), icon: 'add', onClick: () => query.set({ sheet: 'branch' }), tour: 'set-add-branch' }}>
      <SettingsCard title={t('branches.title')} description={t('branches.description', { amount: f.money(data.totalStockHalalas) })} className="gap-4">
        <DataTable
          columns={columns}
          rows={data.rows}
          caption={t('branches.title')}
          selectedKeys={data.selected ? [data.selected.id] : []}
          onRowClick={(r) => selectBranch(r.id)}
          actionsHeader={t('actions.more_proposed')}
          rowActions={(r) => (
            <RowMenu
              title={f.pick(r.shortName)}
              items={[{ key: 'm', label: t('actions.branchModules_proposed'), icon: 'setting-2', onSelect: () => selectBranch(r.id) }]}
            />
          )}
        />
      </SettingsCard>
      {data.selected && <ModulesCard key={data.selected.id} branch={data.selected} />}
      <AddBranchSheet open={sheetOpen} managers={data.managers} onOpenChange={(o) => query.set({ sheet: o ? 'branch' : null })} onAdded={(id) => query.set({ sheet: null, branch: id })} />
    </SettingsFrame>
  )
}

/** Group switches for one branch; each change saves at once (optimistic, reverted by the refresh on failure). */
function ModulesCard({ branch }) {
  const f = useSettingsFormat()
  const { t } = f
  const run = useSettingsAction()
  const toast = useToast()
  const [groups, setGroups] = React.useState(branch.groups)
  const stored = JSON.stringify(branch.groups)
  const [seen, setSeen] = React.useState(stored)
  if (seen !== stored) {
    setSeen(stored)
    setGroups(branch.groups)
  }
  const [busy, setBusy] = React.useState(null)
  const name = f.pick(branch.shortName)

  const toggle = async (g, on) => {
    setGroups((s) => ({ ...s, [g]: on }))
    setBusy(g)
    const res = await run('branch-modules', { branchId: branch.id, groups: { [g]: on } }, {
      onOk: () => toast(t('toast.savedTitle'), t('toast.savedBody.branches_proposed', { branch: name })),
    })
    if (!res) setGroups((s) => ({ ...s, [g]: !on }))
    setBusy(null)
  }

  return (
    <section id="branch-modules" className="scroll-mt-24" data-tour="set-branch-modules">
      <SettingsCard title={t('branches.modulesCard.title', { branch: name })} description={t('branches.modulesCard.description')}>
        <div className="flex flex-col gap-5" data-tour="set-branch-switches">
          {GROUP_KEYS.map((g) => (
            <ChoiceRow
              key={g}
              control="switch"
              label={t(`branches.modulesCard.${ROW_COPY[g][0]}`)}
              description={t(`branches.modulesCard.${ROW_COPY[g][1]}`)}
              checked={!!groups[g]}
              disabled={busy === g}
              onCheckedChange={(v) => toggle(g, v === true)}
            />
          ))}
        </div>
        <Alert variant="info" icon="info-circle">
          <AlertTitle>{t('branches.modulesCard.alertTitle')}</AlertTitle>
          <AlertDescription>{t('branches.modulesCard.alertBody')}</AlertDescription>
        </Alert>
      </SettingsCard>
    </section>
  )
}

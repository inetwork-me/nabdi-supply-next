'use client'

// Receiving page top (map §5.0) + the module's overlays shared by the three tabs:
//   ?return=new[&grn=GRN-…&batch=B-…]  → Return sheet (76:4235)
//   ?grn=GRN-…                         → Receipt detail sheet (not designed; read-only, lead decision)
//   ?ret=RET-…                         → Return detail sheet (not designed; read-only, lead decision)
// Tabs are routes: Segmented Tabs whose triggers push the locale-aware route (as Stock).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/nabdi/page-header'
import { notify } from '@/components/nabdi/notify'
import { ReturnSheet } from './return-sheet'
import { ReceiptDetailSheet, ReturnDetailSheet } from './detail-sheets'
import { useReceivingQuery } from './use-receiving'

export const RECEIVING_TABS = [
  { key: 'awaiting', href: '/receiving' },
  { key: 'receipts', href: '/receiving/receipts' },
  { key: 'returns', href: '/receiving/returns' },
]

const Ctx = React.createContext({ newReturn: () => {}, comingSoon: () => {} })
export const useReceivingActions = () => React.useContext(Ctx)

/** Holds the overlays for the page. data = { returnForm, detail, branches, today } from the tab read. */
export function ReceivingProvider({ data, children }) {
  const tc = useTranslations('common')
  const query = useReceivingQuery()
  const sp = query.sp
  const value = React.useMemo(
    () => ({
      newReturn: (grn = null, batch = null) => query.set({ return: 'new', ret: null, grn, batch }),
      comingSoon: () => notify.info(tc('comingSoon')),
    }),
    [query, tc],
  )
  const returnOpen = sp.get('return') === 'new'
  const detailOpen = (key) => !returnOpen && !!data?.detail && sp.get(key) === data.detail.id
  return (
    <Ctx.Provider value={value}>
      {children}
      {data?.returnForm && (
        <ReturnSheet
          open={returnOpen}
          onOpenChange={(open) => !open && query.set({ return: null, grn: null, batch: null })}
          form={data.returnForm}
          initialGrn={returnOpen ? sp.get('grn') : null}
          initialBatch={sp.get('batch')}
        />
      )}
      {data?.detailKind === 'receipt' && data.detail && (
        <ReceiptDetailSheet open={detailOpen('grn')} onOpenChange={(open) => !open && query.set({ grn: null })} detail={data.detail} branches={data.branches} />
      )}
      {data?.detailKind === 'return' && data.detail && (
        <ReturnDetailSheet open={detailOpen('ret')} onOpenChange={(open) => !open && query.set({ ret: null })} detail={data.detail} branches={data.branches} />
      )}
    </Ctx.Provider>
  )
}

/** Page Header (title, subtitle, Export list + New return request) and the tabs row (no tab-row action). */
export function ReceivingPageTop({ tab, onExport }) {
  const t = useTranslations('receiving')
  const actions = useReceivingActions()
  const router = useRouter()
  React.useEffect(() => {
    for (const s of RECEIVING_TABS) router.prefetch(s.href)
  }, [router])
  const go = (key) => {
    const s = RECEIVING_TABS.find((x) => x.key === key)
    if (!s || key === tab) return
    router.push(s.href)
  }
  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        secondary={{ label: t('actions.exportList'), icon: 'export', onClick: onExport ?? actions.comingSoon, disabled: !onExport }}
        primary={{ label: t('actions.newReturn'), icon: 'refresh', onClick: () => actions.newReturn() }}
      />
      <div className="flex flex-wrap items-center justify-start gap-3">
        {/* Controlled by the route only: Next keeps visited routes alive (hidden), so no local "active" state that could go stale. */}
        <Tabs value={tab} onValueChange={go} activationMode="manual" className="min-w-0">
          <TabsList aria-label={t('tabs.label')}>
            {RECEIVING_TABS.map((s) => (
              <TabsTrigger key={s.key} value={s.key}>
                {t(`tabs.${s.key}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
    </>
  )
}

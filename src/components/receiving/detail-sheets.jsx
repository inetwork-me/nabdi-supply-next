'use client'

// Receipt (GRN) and return (RET) detail: NOT designed (map §5.D #6). Lead decision: a read-only DS Sheet per document
// (?grn=<id> on Receipts, ?ret=<id> on Returns) so rows and the toast «افتحه» have a target. Composed of DS parts only.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { SummaryBox } from '@/components/supply/summary-box'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { RECEIPT_TONE, RETURN_TONE, compensationKey, receiptStatusKey, returnStatusKey, useReceivingFormat } from './use-receiving'

const Id = ({ children }) => <bdi dir="ltr">{children}</bdi>

function Lines({ children }) {
  const items = React.Children.toArray(children).filter(Boolean)
  return (
    <div className="flex flex-col">
      {items.map((c, i) => (
        <React.Fragment key={i}>
          {i > 0 && <Separator />}
          {c}
        </React.Fragment>
      ))}
    </div>
  )
}

export function ReceiptDetailSheet({ open, onOpenChange, detail, branches }) {
  const t = useTranslations('receiving')
  const f = useReceivingFormat(branches)
  const router = useRouter()
  const d = detail
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('detail.grnTitle_proposed', { id: d.id })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('detail.grnDescription_proposed', { provider: f.pick(d.providerName), date: f.hijri(d.receivedAt) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody data-tour="rcv-receipt-sheet">
          <SummaryBox
            lines={[
              { key: 'po', label: t('detail.po'), value: d.poId },
              { key: 'b', label: t('detail.branch'), value: f.branchFull(d.branchId) },
              { key: 'u', label: t('detail.receivedBy'), value: f.pick(d.byName) },
              { key: 'time', label: t('table.receivedOn'), value: `${f.hijri(d.receivedAt)} · ${f.time(d.receivedAt)}` },
              d.invoiceId && {
                key: 'inv',
                label: t('detail.invoice_proposed'),
                value: (
                  <Link href={`/invoices/${encodeURIComponent(d.invoiceId)}`} className="text-primary underline-offset-4 hover:underline">
                    <bdi dir="ltr">{d.invoiceId}</bdi>
                  </Link>
                ),
              },
            ].filter(Boolean)}
          >
            <div className="flex items-baseline justify-between gap-4">
              <dt className="type-body-sm text-muted-foreground">{t('detail.status')}</dt>
              <dd>
                <Badge variant={RECEIPT_TONE[d.status]} tone="soft">{t(receiptStatusKey(d.status))}</Badge>
              </dd>
            </div>
          </SummaryBox>
          <div className="flex flex-col gap-1">
            <h3 className="type-label text-foreground">{t('detail.lines_proposed')}</h3>
            <Lines>
              {d.lines.map((l) => (
                <div key={`${l.productId}-${l.batchId}`} className="flex flex-col gap-0.5 py-3" data-tour={l === d.lines[0] ? 'rcv-receipt-line' : undefined}>
                  <span className="type-label-sm text-foreground">{f.pick(l.product?.name)}</span>
                  <span className="type-body-sm text-muted-foreground">
                    {t('detail.lineQty_proposed', { received: f.n(l.qtyReceived), ordered: f.n(l.qtyOrdered), unit: f.unit(l.product?.unit, l.qtyOrdered) })}
                  </span>
                  {l.batchId && (
                    <span className="type-caption text-muted-foreground">
                      {t('detail.lineBatch_proposed', { batch: l.batchId, date: l.expiry ? f.hijri(l.expiry) : t('receive.noExpiry_proposed') })}
                    </span>
                  )}
                  {(l.qtyDamaged > 0 || l.qtyShort > 0) && (
                    <span className="type-caption text-warning">
                      {[l.qtyDamaged > 0 && t('detail.damaged_proposed', { qty: f.n(l.qtyDamaged) }), l.qtyShort > 0 && t('detail.short_proposed', { qty: f.n(l.qtyShort) })].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </div>
              ))}
            </Lines>
          </div>
          {d.note && (
            <div className="flex flex-col gap-1">
              <h3 className="type-label text-foreground">{t('detail.note')}</h3>
              <p className="type-body-sm text-muted-foreground">{d.note}</p>
            </div>
          )}
          <SummaryBox lines={[{ key: 'v', label: t('detail.payable_proposed'), value: f.money2(d.valueHalalas) }]} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={() => router.push(`/purchase-orders/${encodeURIComponent(d.poId)}`)}>
            {t('detail.viewPo')}
          </Button>
          <Button type="button" onClick={() => router.replace(`/receiving/receipts?return=new&grn=${encodeURIComponent(d.id)}`, { scroll: false })} data-tour="rcv-receipt-return">
            {t('detail.newReturn')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

export function ReturnDetailSheet({ open, onOpenChange, detail, branches }) {
  const t = useTranslations('receiving')
  const f = useReceivingFormat(branches)
  const router = useRouter()
  const d = detail
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('detail.retTitle_proposed', { id: d.id })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('detail.grnDescription_proposed', { provider: f.pick(d.providerName), date: f.hijri(d.createdAt) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody data-tour="rcv-return-sheet">
          <SummaryBox
            lines={[
              d.grnId && { key: 'grn', label: t('detail.grn'), value: d.grnId },
              d.poId && { key: 'po', label: t('detail.po'), value: d.poId },
              { key: 'c', label: t('detail.createdAt_proposed'), value: f.hijri(d.createdAt) },
              d.compensation && { key: 'comp', label: t('detail.compensation'), value: t(compensationKey(d.compensation)) },
            ].filter(Boolean)}
          >
            <div className="flex items-baseline justify-between gap-4">
              <dt className="type-body-sm text-muted-foreground">{t('detail.status')}</dt>
              <dd>
                <Badge variant={RETURN_TONE[d.status]} tone="soft">{t(returnStatusKey(d.status))}</Badge>
              </dd>
            </div>
          </SummaryBox>
          <div className="flex flex-col gap-1">
            <h3 className="type-label text-foreground">{t('detail.lines_proposed')}</h3>
            <Lines>
              {d.lines.map((l, i) => (
                <div key={i} className="flex flex-col gap-0.5 py-3">
                  <span className="type-label-sm text-foreground">{f.pick(l.product?.name)}</span>
                  <span className="type-body-sm text-muted-foreground">
                    {t('detail.returnQty_proposed', { qty: f.n(l.qty), unit: f.unit(l.product?.unit, l.qty), batch: l.batchId ?? '—' })}
                  </span>
                  {l.reason && <span className="type-caption text-muted-foreground">{f.pick(l.reason)}</span>}
                  {l.qtyHeld > 0 && (
                    <span className="type-caption text-warning">{t('detail.held_proposed', { qty: `${f.n(l.qtyHeld)} ${f.unit(l.product?.unit, l.qtyHeld)}` })}</span>
                  )}
                </div>
              ))}
            </Lines>
          </div>
          {(d.details || d.offer) && (
            <div className="flex flex-col gap-1">
              <h3 className="type-label text-foreground">{t('detail.details')}</h3>
              {d.details && <p className="type-body-sm text-muted-foreground">{d.details}</p>}
              {d.offer && <p className="type-body-sm text-muted-foreground">{f.pick(d.offer)}</p>}
            </div>
          )}
          <SummaryBox lines={[{ key: 'v', label: t('detail.value_proposed'), value: f.money2(d.valueHalalas) }]} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('actions.close')}
          </Button>
          {d.grnId && (
            <Button type="button" onClick={() => router.push(`/receiving/receipts?grn=${encodeURIComponent(d.grnId)}`)} data-tour="rcv-return-view-receipt">
              {t('rowMenu_proposed.viewReceipt')}
            </Button>
          )}
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

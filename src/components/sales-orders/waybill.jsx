'use client'

// Waybill print (not designed: `waybill_proposed`). Hidden on screen; window.print() shows only this block for the
// detail content (the page body is print:hidden).
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ltr } from '@/lib/domain/ids'
import { KeyValue } from './parts'

export function Waybill({ data, f }) {
  const { t } = f
  const { so } = data
  const s = so.shipping ?? {}
  const to = [f.pick(data.buyer?.name), f.pick(so.deliverTo), f.pick(data.buyer?.city)].filter(Boolean).join(' · ')
  return (
    <section aria-hidden="true" className="hidden flex-col gap-6 print:flex">
      <h1 className="type-h2 text-foreground">{`${t('waybill_proposed.title')} · ${ltr(so.id)}`}</h1>
      <dl className="flex flex-col gap-2">
        <KeyValue label={t('waybill_proposed.from')} value={f.pick(data.branch?.name)} />
        <KeyValue label={t('waybill_proposed.to')} value={to} />
        <KeyValue label={t('detail.delivery.by')} value={f.hijri(so.dueAt)} />
        {s.trackingNo && <KeyValue label={t('shipSheet.shipmentNo')} value={<bdi dir="ltr">{s.trackingNo}</bdi>} />}
        {s.cartons != null && <KeyValue label={t('shipSheet.cartons')} value={f.n(s.cartons)} />}
      </dl>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('detail.items.cols.product')}</TableHead>
            <TableHead>{t('shipSheet.batch')}</TableHead>
            <TableHead>{t('detail.items.cols.qty')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.lines.flatMap((l) =>
            l.picks.map((p) => (
              <TableRow key={`${l.key}-${p.batchId}`}>
                <TableCell>{`${f.pick(l.product?.name)} · ${ltr(l.product?.code ?? '')}`}</TableCell>
                <TableCell><bdi dir="ltr">{p.batchId}</bdi></TableCell>
                <TableCell>{f.qty(p.qty, l.product?.unit)}</TableCell>
              </TableRow>
            )),
          )}
        </TableBody>
      </Table>
      <p className="mt-12 border-t border-border pt-2 type-body-sm text-muted-foreground">{t('waybill_proposed.receivedBy')}</p>
    </section>
  )
}

'use client'

// Invoice PDF = print view (lead decision; not designed: `print_proposed`). Hidden on screen; window.print() shows
// only this block (the page body is print:hidden and the shell hides itself in print). Formal A4: seller header
// with VAT and CR, title + number, dates, buyer, lines, totals and the ZATCA QR placeholder (QR is mocked).
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatPercent } from '@/lib/money'
import { KeyValue } from './parts'

export function InvoicePrint({ data, f }) {
  const { t } = f
  const inv = data.invoice
  const sales = inv.kind === 'sales'
  const s = data.seller
  const b = data.buyer
  const rate = formatPercent(data.vatRatePct, { decimals: 0, locale: f.locale })
  const name = (p) => (p?.extra ? t('detail.businessBranch', { name: f.pick(p.name), branch: f.pick(p.extra) }) : f.pick(p?.name))
  const addr = (p) => (p?.address ?? []).map((a) => f.pick(a)).join(' · ')
  return (
    <section aria-hidden="true" className="hidden flex-col gap-6 text-foreground print:flex">
      <style>{'@page { size: A4; margin: 14mm }'}</style>
      <header className="flex items-start justify-between gap-6 border-b border-border pb-4">
        <div className="flex flex-col gap-1">
          {s?.logo && (
            // eslint-disable-next-line @next/next/no-img-element -- a stored data URL, printed as is
            <img src={s.logo} alt="" className="mb-1 h-12 w-auto object-contain" />
          )}
          <span className="type-h3">{name(s)}</span>
          <span className="type-body-sm text-muted-foreground">{addr(s)}</span>
          <span className="type-body-sm">
            {t('detail.vatNo')}: <bdi dir="ltr">{s?.vatNo ?? '—'}</bdi> · {t('detail.cr')}: <bdi dir="ltr">{s?.cr ?? '—'}</bdi>
          </span>
        </div>
        <div className="flex flex-col items-end gap-1 text-end">
          <h1 className="type-h2">{t(sales ? 'print_proposed.title' : 'print_proposed.titlePurchase')}</h1>
          <span className="type-label">
            {t('print_proposed.number')}: <bdi dir="ltr">{inv.number}</bdi>
          </span>
        </div>
      </header>
      <div className="grid grid-cols-2 gap-8">
        <dl className="flex flex-col gap-1">
          <KeyValue label={t('detail.buyer')} value={name(b)} />
          <KeyValue label={t('detail.vatNo')} value={<bdi dir="ltr">{b?.vatNo ?? '—'}</bdi>} />
          <KeyValue label={t('detail.cr')} value={<bdi dir="ltr">{b?.cr ?? '—'}</bdi>} />
          <KeyValue label={t('detail.address')} value={addr(b) || '—'} />
        </dl>
        <dl className="flex flex-col gap-1">
          <KeyValue label={t('detail.issueDate')} value={`${f.short(inv.issuedAt)} · ${inv.issuedAt?.slice(0, 10) ?? ''}`} />
          <KeyValue label={t('detail.supplyDate')} value={f.short(inv.supplyDate)} />
          <KeyValue label={t('detail.dueDate')} value={f.short(inv.dueAt)} />
          <KeyValue label={t('print_proposed.order')} value={<bdi dir="ltr">{inv.orderId ?? '—'}</bdi>} />
          <KeyValue label={t('detail.paymentTerms')} value={data.termsDays ? t('terms.net', { days: data.termsDays }) : t('terms.cash_proposed')} />
        </dl>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('lines.product')}</TableHead>
            <TableHead>{t('lines.qtyPrice')}</TableHead>
            <TableHead>{t('lines.batch')}</TableHead>
            <TableHead>{t('lines.vat')}</TableHead>
            <TableHead className="text-end">{t('lines.beforeVat')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.lines.map((l) => (
            <TableRow key={l.key}>
              <TableCell>
                {f.pick(l.product?.name)} · <bdi dir="ltr">{l.product?.code}</bdi>
              </TableCell>
              <TableCell>
                {t('lines.qty_proposed', { qty: f.n(l.qty), unit: f.unit(l.product?.unit, l.qty) })} · {t('lines.perUnit', { price: f.money(l.priceHalalas) })}
              </TableCell>
              <TableCell>
                <bdi dir="ltr">{l.batches.map((x) => x.id).join(', ') || '—'}</bdi>
              </TableCell>
              <TableCell>{rate}</TableCell>
              <TableCell className="text-end">
                <bdi>{f.money(l.net)}</bdi>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex items-start justify-between gap-8">
        {sales && data.eInvoiceQr !== false ? (
          <div className="flex flex-col items-center gap-1">
            <div className="flex size-28 items-center justify-center rounded-md border-2 border-dashed border-border type-label text-muted-foreground">
              {t('print_proposed.qr')}
            </div>
            <span className="type-caption text-muted-foreground">{t('print_proposed.qrHint')}</span>
          </div>
        ) : (
          <span />
        )}
        <dl className="flex w-[320px] flex-col gap-2">
          <KeyValue label={t('lines.subtotal')} value={<bdi>{f.money(inv.subtotal)}</bdi>} />
          <KeyValue label={t('lines.vatLine', { rate })} value={<bdi>{f.money(inv.vat)}</bdi>} />
          <KeyValue label={t('lines.total')} value={<bdi>{f.money(inv.total)}</bdi>} emphasis className="border-t border-border pt-2" />
        </dl>
      </div>
    </section>
  )
}

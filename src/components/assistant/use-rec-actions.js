'use client'

import { useCallback, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { notify } from '@/components/nabdi/notify'
import { ltr } from '@/lib/domain/ids'

/** The product noun inside a stored list title («اعرض 380 علبة مسحات كحولية» → «مسحات كحولية»; "List 380 boxes of alcohol swabs" → "alcohol swabs"). */
export function productNoun(rec, locale) {
  const title = String(rec?.title?.[locale] ?? '')
  if (locale === 'ar') {
    const rest = title.replace(/^اعرض\s+[\d,]+\s+/, '')
    const unit = rec?.product?.unit?.ar
    return (unit && rest.startsWith(`${unit} `) ? rest.slice(unit.length + 1) : rest) || rec?.product?.name?.ar || ''
  }
  const rest = title.replace(/^List\s+[\d,]+\s+/, '').replace(/^[A-Za-z]+\s+of\s+/, '')
  return rest || rec?.product?.name?.en || ''
}

/**
 * accept / edit / dismiss against POST /api/actions/assistant/*. On success: the type's toast, the card leaves at once
 * (onDone), then router.refresh() so counts and the sidebar badge follow. On failure: notify.error with the message key.
 */
export function useRecActions(f, { onDone } = {}) {
  const router = useRouter()
  const tc = useTranslations('common')
  const [busyId, setBusyId] = useState(null)

  const errorText = useCallback((code) => {
    if (f.t.has(`errors.${code}`)) return f.t(`errors.${code}`)
    if (tc.has(`errors.${code}`)) return tc(`errors.${code}`)
    return tc('errors.server')
  }, [f, tc])

  const toastFor = useCallback((rec, { recommendation, result }) => {
    const t = f.t
    const qty = recommendation?.outcome?.editedQty ?? rec.action?.qty
    const viewListing = { label: t('toast.viewListing'), onClick: () => router.push(result?.href ?? '/listings') }
    switch (rec.type) {
      case 'list':
        return notify.success(t('toast.listedTitle', { qty: f.qty(qty, rec.product), product: productNoun(rec, f.locale) }), { description: t('toast.listedBody'), action: viewListing })
      case 'sell-first':
        return result?.listingId
          ? notify.success(t('toast.sellFirstListed', { batch: ltr(rec.batchId) }), { description: t('toast.listedBody'), action: viewListing })
          : notify.success(t('toast.sellFirstNoSell', { batch: ltr(rec.batchId) }), { description: t('toast.sellFirstNoSellBody') })
      case 'drop-price': {
        const price = recommendation?.outcome?.edited?.priceHalalas ?? rec.action?.priceHalalas
        return notify.success(t('toast.discountApplied', { batch: ltr(rec.batchId) }), { description: t('toast.discountAppliedBody', { price: f.money(price) }), ...(result?.listingId ? { action: viewListing } : {}) })
      }
      case 'reorder':
        return notify.success(t('toast.rfqDraft', { id: ltr(result?.rfqId ?? '') }), { description: t('toast.rfqDraftBody'), action: { label: t('toast.viewRfq'), onClick: () => router.push(result?.href ?? '/rfq') } })
      case 'write-off':
        return notify.success(t('toast.writtenOff', { qty: f.qty(qty, rec.product), batch: ltr(rec.batchId) }), { description: t('toast.writtenOffBody', { amount: f.whole(-(result?.lossHalalas ?? 0)) }) })
      default:
        return notify.success(t('toast.refreshed'))
    }
  }, [f, router])

  const run = useCallback(async (rec, url, body, after) => {
    setBusyId(rec.id)
    try {
      const data = await postAction(url, body)
      after(data)
      onDone?.(rec.id)
      router.refresh()
      return true
    } catch (e) {
      notify.error(errorText(e.code))
      if (e.code === 'recNotOpen') router.refresh()
      return false
    } finally {
      setBusyId(null)
    }
  }, [errorText, onDone, router])

  const accept = useCallback((rec) => run(rec, '/api/actions/assistant/accept', { id: rec.id }, (d) => toastFor(rec, d)), [run, toastFor])
  const edit = useCallback((rec, values) => run(rec, '/api/actions/assistant/edit', { id: rec.id, ...values }, (d) => toastFor(rec, d)), [run, toastFor])
  const dismiss = useCallback((rec, reason) => run(rec, '/api/actions/assistant/dismiss', { id: rec.id, reason }, () => notify.success(f.t('toast.dismissed'))), [run, f])

  return { accept, edit, dismiss, busyId }
}

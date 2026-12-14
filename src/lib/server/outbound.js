import 'server-only'
import { readCollection } from './store'
import { ActionError } from './http'

/**
 * Never app-only (brief §6): anything sent to another provider goes by WhatsApp, SMS, email and/or print, not only
 * inside Nabdi. This build mocks the sending: it logs, sends nothing over the network, and returns the `sentVia` record
 * the caller stores on its document (the invoices.sentVia shape: {whatsapp:{at}|null, sms:{at}|null, email:{at}|null,
 * printed:boolean}). Wave 5 invoices reuse it.
 */

export const CHANNELS = ['whatsapp', 'sms', 'email', 'print']

/** The contact a message to this provider goes to: orderContact for order traffic, else contact. */
function contactOf(provider, kind) {
  return (kind === 'order' ? provider.orderContact : null) ?? provider.contact ?? {}
}

/**
 * Send (mocked) to a provider. channels ⊆ CHANNELS, at least one. A channel the provider has no address for is
 * skipped (null in sentVia), so the caller can tell the user. Returns { sentVia, skipped }.
 * @param {{partyId:string, channels:string[], template:string, params?:object, ref:{type:string,id:string}, at:string, kind?:'order'|'general'}} args
 */
export async function sendToPartyLocked({ partyId, channels, template, params = {}, ref, at, kind = 'order' }) {
  if (!Array.isArray(channels) || channels.length === 0 || channels.some((c) => !CHANNELS.includes(c))) throw new ActionError('channelsInvalid')
  const providers = await readCollection('providers')
  const provider = providers.find((p) => p.id === partyId)
  if (!provider) throw new ActionError('providerNotFound', 404)
  const c = contactOf(provider, kind)
  const address = { whatsapp: c.whatsapp ?? c.phone, sms: c.phone, email: c.email, print: true }
  const sentVia = { whatsapp: null, sms: null, email: null, printed: false }
  const skipped = []
  for (const ch of channels) {
    if (!address[ch]) { skipped.push(ch); continue }
    if (ch === 'print') sentVia.printed = true
    else sentVia[ch] = { at }
    console.info('[outbound]', ch, '→', partyId, template, ref?.type, ref?.id, JSON.stringify(params))
  }
  return { sentVia, skipped }
}

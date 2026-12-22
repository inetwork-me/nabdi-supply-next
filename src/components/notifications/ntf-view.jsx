'use client'

// Notifications tabs (map §3: All 155:2900 · Orders 155:4202 · Stock & expiry 155:5256 · Payments 155:6302; 768 155:3652 …).
// Page top → [list card 736 | Channels card 360] (768: stacked). Rows are links to their target; a click marks the row
// read (optimistic, not awaited). Overlay in the URL: ?settings=1 (Notification settings sheet).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { ListRow, ListRows } from '@/components/supply/list-row'
import { GROUP_LABEL, groupRows } from '@/lib/domain/notifications-view'
import { NtfPageTop } from './ntf-frame'
import { NtfSettingsSheet } from './ntf-settings-sheet'
import { useNtfActions, useNtfText } from './use-notifications'

/** ?settings=1 open / close (the param only; the tab stays). */
function useSettingsParam() {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const open = sp.get('settings') === '1'
  const set = React.useCallback(
    (on) => {
      const next = new URLSearchParams(sp.toString())
      if (on) next.set('settings', '1')
      else next.delete('settings')
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [router, pathname, sp],
  )
  return [open, set]
}

export function NtfView({ data }) {
  const t = useTranslations('notifications')
  const tx = useNtfText()
  const actions = useNtfActions()
  const [settingsOpen, setSettingsOpen] = useSettingsParam()
  const [marking, setMarking] = React.useState(false)
  // Rows clicked here are shown read at once (the server agrees after the refresh).
  const [readLocal, setReadLocal] = React.useState(() => new Set())
  const tab = data.tab
  const count = data.counts[tab]
  const rows = data.rows.map((r) => (r.unread && readLocal.has(r.id) ? { ...r, unread: false } : r))
  const unread = rows.filter((r) => r.unread).length
  const allEmpty = data.counts.all.total === 0

  const markAll = async () => {
    setMarking(true)
    await actions.markAll(tab)
    setMarking(false)
  }
  const openRow = (id, wasUnread) => {
    if (!wasUnread) return
    setReadLocal((s) => new Set(s).add(id))
    actions.read(id)
  }

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <NtfPageTop tab={tab} onMarkAll={unread > 0 ? markAll : null} onSettings={() => setSettingsOpen(true)} marking={marking} />
      {allEmpty ? (
        <NtfEmpty onSettings={() => setSettingsOpen(true)} />
      ) : (
        <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6">
          <Card className="h-full gap-2" aria-labelledby="ntf-list-title" data-tour="ntf-list">
            <div className="flex flex-col gap-0.5">
              <h2 id="ntf-list-title" className="type-h4 text-foreground">{t(`list.title.${tab}`)}</h2>
              <p className="type-caption text-muted-foreground" aria-live="polite">
                {t('list.count', { unread, total: count.total })}
              </p>
            </div>
            {rows.length === 0 ? (
              <Empty icon="notification" title={t('list.emptyTab_proposed')} className="py-12" />
            ) : (
              groupRows(rows, data.today).map((g) => (
                <section key={g.key} aria-labelledby={`ntf-g-${g.key}`} className="flex flex-col">
                  <h3 id={`ntf-g-${g.key}`} className="flex h-12 items-end pb-2 type-caption text-muted-foreground">
                    {t(`list.groups.${GROUP_LABEL[g.key]}`)}
                  </h3>
                  <ListRows>
                    {g.rows.map((r) => (
                      <NtfRow key={r.id} row={r} tx={tx} newLabel={t('list.new')} onOpen={() => openRow(r.id, r.unread)} />
                    ))}
                  </ListRows>
                </section>
              ))
            )}
          </Card>
          <ChannelsCard channels={data.channels} onEdit={() => setSettingsOpen(true)} />
        </div>
      )}
      <NtfSettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        form={data.settingsForm}
        canEdit={data.canEditSettings}
        showAssistant={data.showAssistantType}
      />
    </div>
  )
}

/** One notification: the whole row is a link to its target (Enter works too); click → read (optimistic). */
function NtfRow({ row, tx, newLabel, onOpen }) {
  const title = tx(row.title)
  return (
    <Link
      href={row.target}
      onClick={onOpen}
      data-tour="ntf-row"
      data-unread={row.unread || undefined}
      className="block rounded-lg outline-none transition-colors hover:bg-accent/40 focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <ListRow
        icon={row.icon}
        tone={row.tone}
        className="min-h-[78px] px-1"
        title={<span className={cn(row.unread && 'font-semibold')}>{title}</span>}
        meta={<span className="line-clamp-2">{tx(row.body)}</span>}
        trailing={
          <span className="flex flex-col items-end gap-2 self-start pt-0.5">
            <span className="type-caption whitespace-nowrap text-muted-foreground">{tx(row.time)}</span>
            {row.unread && (
              <Badge variant="primary" tone="solid">
                {newLabel}
              </Badge>
            )}
          </span>
        }
      />
    </Link>
  )
}

/** Side card «توصلك الإشعارات على» (map §3.2): channel rows with On/Off badges, quiet-hours alert, Edit pinned bottom. */
function ChannelsCard({ channels, onEdit }) {
  const t = useTranslations('notifications')
  const tx = useNtfText()
  return (
    <Card className="h-full gap-4" aria-labelledby="ntf-ch-title" data-tour="ntf-channels">
      <div className="flex flex-col gap-0.5">
        <h2 id="ntf-ch-title" className="type-h4 text-foreground">{t('channels.title')}</h2>
        <p className="type-body-sm text-muted-foreground">{t('channels.description')}</p>
      </div>
      <ListRows>
        {channels.rows.map((c) => (
          <ListRow
            key={c.key}
            icon={c.icon}
            tone="primary"
            title={t(c.label)}
            meta={tx(c.detail)}
            trailing={
              <Badge variant={c.on ? 'success' : 'secondary'} tone="solid">
                {t(c.on ? 'channels.on' : 'channels.off')}
              </Badge>
            }
          />
        ))}
      </ListRows>
      {channels.quiet && (
        <Alert variant="info" icon="info-circle">
          <AlertTitle>{t('channels.quietTitle')}</AlertTitle>
          <AlertDescription>{t('channels.quietBody', channels.quiet)}</AlertDescription>
        </Alert>
      )}
      <Button variant="outline" className="mt-auto w-full" onClick={onEdit} data-tour="ntf-settings">
        <Icon name="setting-2" size={16} />
        {t('actions.editSettings')}
      </Button>
    </Card>
  )
}

/** No notifications at all (159:6933): full-width card, Channels card hidden. */
export function NtfEmpty({ onSettings }) {
  const t = useTranslations('notifications')
  return (
    <Card className="min-h-[416px] items-center justify-center">
      <Empty
        icon="notification"
        title={t('states.emptyTitle')}
        description={t('states.emptyBody')}
        className="max-w-[680px]"
        action={
          <Button variant="outline" onClick={onSettings}>
            <Icon name="setting-2" size={16} />
            {t('actions.editSettings')}
          </Button>
        }
      />
    </Card>
  )
}

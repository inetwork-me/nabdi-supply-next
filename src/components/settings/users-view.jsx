'use client'

// Users & roles (map §2.3, Figma 147:3136 · 768 147:3846 · EN 151:10111): «المستخدمون» table (4 per page, `?page=`;
// row ⋯ `_proposed`: change role, resend invite) + «الأدوار» list. Header «ادعُ مستخدم» → Invite sheet `?invite=1`.
import * as React from 'react'
import { Link } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { Pager } from '@/components/nabdi/pager'
import { ListRow, ListRows } from '@/components/supply/list-row'
import { USER_STATUS_TONE } from '@/lib/domain/settings-view'
import { InviteSheet } from './invite-sheet'
import { RoleDialog } from './role-dialog'
import { RowMenu, SettingsCard } from './parts'
import { SettingsFrame } from './settings-frame'
import { useSettingsAction, useSettingsFormat, useSettingsQuery, useToast } from './use-settings'

const STATUS_KEY = { active: 'active', invited: 'invited', inviteExpired: 'inviteExpired_proposed', inactive: 'inactive_proposed' }

export function UsersView({ data }) {
  const f = useSettingsFormat()
  const { t } = f
  const query = useSettingsQuery()
  const run = useSettingsAction()
  const toast = useToast()
  const inviteOpen = query.sp.get('invite') === '1'
  const [roleFor, setRoleFor] = React.useState(null)
  const branchName = (id) => f.pick(data.branches.find((b) => b.id === id)?.shortName)
  const roleOf = (id) => data.roles.find((r) => r.id === id)

  const branchesCell = (b) => {
    if (b.kind === 'all') return <TwoLine className="[&>span:first-child]:type-body-sm" value={t('users.branchesAll')} caption={t('users.branchesCount', { count: b.count })} />
    if (b.kind === 'one') return <TwoLine className="[&>span:first-child]:type-body-sm" value={branchName(b.ids[0])} caption={t('users.branchesCount', { count: 1 })} />
    const rest = b.ids.slice(1)
    const caption = rest.length === 1 ? t('users.branchesAnd', { branch: branchName(rest[0]) }) : t('users.branchesCount', { count: b.count })
    return <TwoLine className="[&>span:first-child]:type-body-sm" value={branchName(b.ids[0])} caption={caption} />
  }
  const roleShort = (id) => (t.has(`users.roleShort.${id}`) ? t(`users.roleShort.${id}`) : t.has(`users.roleShort.${id}_proposed`) ? t(`users.roleShort.${id}_proposed`) : null)
  const signIn = (l) => {
    if (l.key === 'never') {
      return f.locale === 'ar'
        ? <span className="type-label text-foreground">{t('users.lastSignIn.never')}</span>
        : <TwoLine className="[&>span:first-child]:type-label" value={t('users.lastSignIn.never')} caption={t('users.lastSignIn.neverLine2')} />
    }
    if (l.key === 'date') return <span className="type-label text-foreground">{t('users.lastSignIn.date_proposed', { date: f.hijri(l.at) })}</span>
    const time = f.time(l.at)
    return f.locale === 'ar'
      ? <span className="whitespace-nowrap type-label text-foreground">{t(`users.lastSignIn.${l.key}`, { time })}</span>
      : <TwoLine className="[&>span:first-child]:type-label" value={t(`users.lastSignIn.${l.key}`)} caption={t('users.lastSignIn.time', { time })} />
  }

  const resend = (u) =>
    run('resend-invite', { userId: u.id }, {
      onOk: (res) => {
        const sent = ['whatsapp', 'sms', 'email'].filter((k) => res.sentVia?.[k])
        toast(t('toast.inviteResentTitle_proposed'), t('toast.inviteSentBody', { name: f.pick(u.name), channels: f.channelList(sent) }))
      },
    })

  const menu = (u) => {
    const items = []
    if (u.id !== data.currentUserId) items.push({ key: 'role', label: t('actions.changeRole_proposed'), icon: 'key', onSelect: () => setRoleFor(u) })
    if (u.status === 'invited' || u.status === 'inviteExpired') items.push({ key: 'resend', label: t('actions.resendInvite_proposed'), icon: 'send-2', onSelect: () => resend(u) })
    return items
  }

  const columns = [
    { key: 'user', header: t('users.cols.user'), mobile: 'title', cell: (u) => <TwoLine value={f.pick(u.name)} caption={f.pick(u.title) || null} /> },
    { key: 'branches', header: t('users.cols.branches'), hideBelow: 'lg', cell: (u) => branchesCell(u.branches) },
    {
      key: 'role', header: t('users.cols.role'), hideBelow: 'lg',
      cell: (u) => <TwoLine className="[&>span:first-child]:type-body-sm" value={f.pick(roleOf(u.roleId)?.name) || '—'} caption={roleShort(u.roleId)} />,
    },
    { key: 'status', header: t('users.cols.status'), mobile: 'status', width: 140, cell: (u) => <Badge variant={USER_STATUS_TONE[u.status]} tone="soft">{t(`users.status.${STATUS_KEY[u.status]}`)}</Badge> },
    { key: 'last', header: t('users.cols.lastSignIn'), mobile: 'meta', width: 150, cell: (u) => signIn(u.lastSignIn) },
  ]

  return (
    <SettingsFrame section="users" primary={{ label: t('actions.inviteUser'), icon: 'user-add', onClick: () => query.set({ invite: 1 }), tour: 'set-invite-user' }}>
      <SettingsCard title={t('users.title')} description={t('users.description', { users: data.total, branches: data.branches.length })} className="gap-4">
        <DataTable
          columns={columns}
          rows={data.users}
          caption={t('users.title')}
          rowTour={(u) => (u.status === 'invited' || u.status === 'inviteExpired' ? 'set-invited-row' : u.id !== data.currentUserId ? 'set-user-row' : undefined)}
          actionsHeader={t('actions.more_proposed')}
          rowActions={(u) => {
            const items = menu(u)
            return items.length ? <RowMenu title={f.pick(u.name)} items={items} /> : null
          }}
        />
        {data.pages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3" data-tour="set-users-pager">
            <span className="type-body-sm text-muted-foreground">{t('users.pager.showing', { from: data.from, to: data.to, total: data.total })}</span>
            <Pager variant="default" page={data.page} pageCount={data.pages} getHref={(p) => query.hrefFor({ page: p })} linkAs={Link} />
          </div>
        )}
      </SettingsCard>
      <SettingsCard title={t('roles.title')} description={t('roles.description')}>
        <ListRows>
          {data.roles.map((r) => {
            const line = t(`roles.line.${r.id}`, { limit: r.poLimitHalalas != null ? f.money(r.poLimitHalalas) : '' })
            return (
              <ListRow
                key={r.id}
                icon={r.icon}
                title={f.pick(r.name)}
                meta={t('roles.lineWithCount', { line, count: t('roles.count', { count: r.count }) })}
              />
            )
          })}
        </ListRows>
      </SettingsCard>
      <InviteSheet open={inviteOpen} data={data} onOpenChange={(o) => query.set({ invite: o ? 1 : null })} />
      <RoleDialog user={roleFor} roles={data.roles} onOpenChange={(o) => !o && setRoleFor(null)} />
    </SettingsFrame>
  )
}

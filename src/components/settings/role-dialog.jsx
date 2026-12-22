'use client'

// Change role dialog (`_proposed`, Q17: not designed). Dialog (Bottom Sheet below 768) with the Role Select, footer
// «إلغاء» / «احفظ الدور». → POST settings/change-role → toast. Not offered for your own row.
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter,
  ResponsiveDialogHeader, ResponsiveDialogTitle, useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { SettingsField } from './parts'
import { useSettingsAction, useSettingsFormat, useToast } from './use-settings'

export function RoleDialog({ user, roles, onOpenChange }) {
  return (
    <ResponsiveDialog open={!!user} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{user && <RoleForm user={user} roles={roles} onDone={() => onOpenChange(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function RoleForm({ user, roles, onDone }) {
  const f = useSettingsFormat()
  const { t } = f
  const run = useSettingsAction()
  const toast = useToast()
  const size = useResponsiveDialogIsMobile() ? 'xl' : 'default'
  const [roleId, setRoleId] = React.useState(user.roleId)
  const [pending, setPending] = React.useState(false)
  const name = f.pick(user.name)

  const submit = async (e) => {
    e.preventDefault()
    setPending(true)
    const res = await run('change-role', { userId: user.id, roleId }, {
      onOk: () => toast(t('toast.roleChangedTitle_proposed'), t('toast.roleChangedBody_proposed', { name, role: f.pick(roles.find((r) => r.id === roleId)?.name) })),
    })
    setPending(false)
    if (res) onDone()
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{t('actions.changeRole_proposed')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('roleDialog_proposed.description', { name })}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody>
        <SettingsField id="cr-role" label={t('invite.fields.role')} required>
          <ResponsiveSelect id="cr-role" data-tour="set-role-select" size={size} className="w-full" value={roleId} onValueChange={setRoleId} title={t('invite.fields.role')} options={roles.map((r) => ({ value: r.id, label: f.pick(r.name) }))} />
        </SettingsField>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          {t('actions.cancel')}
        </Button>
        <Button type="submit" loading={pending} disabled={pending || roleId === user.roleId} data-tour="set-role-save">
          {t('roleDialog_proposed.save')}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  )
}

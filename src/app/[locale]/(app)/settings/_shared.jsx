// Shared bits of the Settings section routes (private file: not a route). Map §2: each section is its own fixed route;
// the read runs inside Suspense (Loading state 148:5069) and a failed read shows the Error state 148:5166.
import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSettingsSection } from '@/lib/server/settings'
import { SettingsError, SettingsLoading, SettingsNoAccess } from '@/components/settings/settings-states'
import { CompanyView } from '@/components/settings/company-view'
import { BranchesView } from '@/components/settings/branches-view'
import { UsersView } from '@/components/settings/users-view'
import { PaymentView } from '@/components/settings/payment-view'
import { AssistantView } from '@/components/settings/assistant-view'

const one = (v) => (Array.isArray(v) ? v[0] : v) ?? null
const VIEWS = { company: CompanyView, branches: BranchesView, users: UsersView, payment: PaymentView, assistant: AssistantView }
const PREVIEW_STATES = new Set(['loading', 'error', 'noaccess'])

/** Dev-only state preview (?state=loading|error|noaccess) to check the Figma state frames (map §2.8). */
function previewState(sp) {
  if (process.env.NODE_ENV === 'production') return null
  const v = one(sp?.state)
  return PREVIEW_STATES.has(v) ? v : null
}

export function SettingsPage({ section, searchParams }) {
  return (
    <Suspense fallback={<SettingsLoading section={section} />}>
      <SectionContent section={section} searchParams={searchParams} />
    </Suspense>
  )
}

async function SectionContent({ section, searchParams }) {
  await connection()
  const sp = await searchParams
  const preview = previewState(sp)
  if (preview === 'loading') return <SettingsLoading section={section} />
  if (preview === 'error') return <SettingsError section={section} />
  if (preview === 'noaccess') return <SettingsNoAccess />
  let data
  try {
    data = await getSettingsSection(section, { page: one(sp.page), branch: one(sp.branch) })
  } catch (e) {
    console.error('[settings] read failed', section, e)
  }
  if (!data) return <SettingsError section={section} />
  if (data.noAccess) return <SettingsNoAccess />
  const View = VIEWS[section]
  return <View data={data} />
}

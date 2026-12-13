import { redirect } from '@/i18n/navigation'

// Until the pages exist (Wave 1+), the locale root opens the design system showcase.
export default async function Home({ params }) {
  const { locale } = await params
  redirect({ href: '/ds', locale })
}

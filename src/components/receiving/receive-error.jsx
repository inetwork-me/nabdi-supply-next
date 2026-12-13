'use client'

// Receive page read failed (not designed; map §5.10 `_proposed`): the module's error row with Try again.
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { ErrorRow } from './states'

export function ReceiveReadError() {
  const t = useTranslations('receiving')
  const router = useRouter()
  return <ErrorRow title={t('states.errorTitle')} body={t('states.errorBody')} retry={t('actions.tryAgain')} onRetry={() => router.refresh()} />
}

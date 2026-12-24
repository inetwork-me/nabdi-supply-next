'use client'

// Small Settings pieces composed from DS parts only: the section card (Card p-6 + Titles), the panel Actions row
// («إلغاء» Outline + «احفظ التغييرات» Default, primary rightmost in AR), an LTR Input for ids / emails / IBANs that
// still sits at the field's start side in Arabic, the number Input with a unit suffix (DS gap §2.D #4), a read-only
// Input (DS gap §2.D #5), a Field wrapper with the inline error, and the row ⋯ menu.
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { ActionGroup } from '@/components/nabdi/page-header'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'

export function SettingsCard({ title, description, className, children, titleId }) {
  return (
    <Card className={cn('gap-5', className)} aria-labelledby={titleId}>
      <CardHeader>
        <CardTitle as="h2" id={titleId}>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      {children}
    </Card>
  )
}

/** Panel end: Cancel resets the draft, Save posts the section (map §2.0 "Save behaviour"). */
export function FormActions({ onCancel, pending }) {
  const t = useTranslations('settings')
  return (
    <ActionGroup className="justify-start gap-3">
      <Button type="button" variant="outline" onClick={onCancel} disabled={pending} data-tour="set-cancel">
        {t('actions.cancel')}
      </Button>
      <Button type="submit" loading={pending} disabled={pending} data-tour="set-save">
        {t('actions.save')}
      </Button>
    </ActionGroup>
  )
}

/** A Field: label (+ «*»), control, description or the inline error. */
export function SettingsField({ id, label, required, description, error, className, children }) {
  return (
    <Field data-invalid={!!error || undefined} className={className}>
      <FieldLabel htmlFor={id} required={required}>{label}</FieldLabel>
      {children}
      {error ? <FieldError>{error}</FieldError> : description ? <FieldDescription>{description}</FieldDescription> : null}
    </Field>
  )
}

/** Input whose value is LTR (ids, emails, IBAN): typed left-to-right, aligned to the field's start side in Arabic too. */
export function LtrInput({ className, ...props }) {
  const rtl = useLocale() === 'ar'
  return <Input dir="ltr" className={cn('tabular-nums', rtl ? 'text-end' : 'text-start', className)} {...props} />
}

/** Read-only value in an Input box (muted background), e.g. VAT rate, invoice prefix, next number. */
export function ReadOnlyInput({ className, ltr = false, ...props }) {
  const rtl = useLocale() === 'ar'
  return (
    <Input
      readOnly
      aria-readonly="true"
      dir={ltr ? 'ltr' : undefined}
      className={cn('bg-muted text-muted-foreground tabular-nums focus-visible:border-input', ltr && (rtl ? 'text-end' : 'text-start'), className)}
      {...props}
    />
  )
}

/** Whole-number Input with a unit suffix inside the box («30 يوم», «8%»). */
export function UnitInput({ id, value, onChange, unit, invalid, describedBy, max = 3 }) {
  const rtl = useLocale() === 'ar'
  if (rtl && unit === '%') {
    // «8%»: the sign stays on the number's right in Arabic too (Latin-digit percent), so the unit leads the row.
    return (
      <InputGroup>
        <InputGroupAddon align="inline-start">
          <InputGroupText className="text-foreground">%</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          id={id} inputMode="numeric" autoComplete="off" dir="ltr" maxLength={max} value={value}
          aria-invalid={invalid || undefined} aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
          className="text-end tabular-nums"
        />
      </InputGroup>
    )
  }
  return (
    <InputGroup>
      <InputGroupInput
        id={id}
        inputMode="numeric"
        autoComplete="off"
        dir="ltr"
        maxLength={max}
        value={value}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
        className="min-w-[2ch] flex-none tabular-nums [field-sizing:content]"
      />
      {/* the unit sits right after the number (Figma «30 يوم»); the rest of the box still focuses the input */}
      <InputGroupAddon align="inline-end" className="flex-1 justify-start">
        <InputGroupText className="text-foreground">{unit}</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
  )
}

/** Ghost sm `more` icon button opening the row menu (DropdownMenu ≥768, Bottom Sheet below). */
export function RowMenu({ title, items }) {
  const t = useTranslations('settings.actions')
  return (
    <ResponsiveMenu
      title={title}
      items={items}
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={`${t('more_proposed')} · ${title}`} className="max-md:size-11">
          <Icon name="more" size={16} />
        </Button>
      }
    />
  )
}

'use client'

import { Children, Fragment, isValidElement } from 'react'
import { useLocale } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'

/**
 * Button group with the Nabdi order: the PRIMARY is the visually rightmost button in both languages.
 * Pass children in logical order [secondary…, primary] (last = primary).
 * English: DOM order as given (primary last = right). Arabic: DOM order reversed (primary first = right in RTL),
 * so keyboard order also follows the reading direction.
 */
export function ActionGroup({ className, children, ...props }) {
  const rtl = useLocale() === 'ar'
  const items = Children.toArray(children)
  return <div {...props} className={cn('flex flex-wrap items-center gap-2', className)}>{rtl ? items.reverse() : items}</div>
}

/** action = { label, icon, onClick, href, linkAs, disabled, tour } (tour = v1.2 `data-tour` id on the button) */
function ActionButton({ action, variant, size, className }) {
  const { label, icon, onClick, href, linkAs: L = Link, disabled, tour } = action
  const content = (
    <>
      {icon && <Icon name={icon} size={16} />}
      {label}
    </>
  )
  if (href)
    return (
      <Button variant={variant} size={size} asChild className={className} data-tour={tour}>
        <L href={href}>{content}</L>
      </Button>
    )
  return (
    <Button variant={variant} size={size} onClick={onClick} disabled={disabled} className={className} data-tour={tour}>
      {content}
    </Button>
  )
}

export function RoundPrimary({ action }) {
  const { label, icon = 'add', onClick, href, disabled = false, linkAs: L = Link, tour } = action
  const btn = href ? (
    <Button size="icon" shape="round" asChild aria-label={label} className="max-md:size-11" data-tour={tour}>
      <L href={href}>
        <Icon name={icon} size={16} />
      </L>
    </Button>
  ) : (
    <Button size="icon" shape="round" aria-label={label} onClick={onClick} disabled={disabled} className="max-md:size-11" data-tour={tour}>
      <Icon name={icon} size={16} />
    </Button>
  )
  return <SimpleTooltip label={label}>{btn}</SimpleTooltip>
}

/**
 * Compact page top (v1.1, Figma «Tabs row» / «Page actions» / «Greeting»; DS Page Header 42:240 no longer draws a title).
 * - Always: one sr-only <h1> with the page name (= last breadcrumb).
 * - `greeting = { text, date }` (Dashboard only; `{ loading: true }` = one skeleton line while it streams): one line, sentence `type-title` + Hijri date `type-body-sm` muted.
 * - One row: `tabs` at the logical start, the «Page actions» group at the logical end. No tabs → actions-only row
 *   justified to the end. No tabs and no buttons → nothing.
 * - Group order left→right in both languages: extra… · secondary (Outline) · primary (Default), so the Arabic primary
 *   is the rightmost button and the English primary is last.
 * - Below lg: extra… · round primary Icon Button (aria-label + tooltip); the secondary isn't in the row.
 * primary / secondary = { label, icon, onClick | href, linkAs, disabled }. `extra` = action objects (rendered Outline)
 * or ready nodes, in logical order. `actions` = ready nodes [secondary…, primary] replacing secondary+primary on lg+.
 * variant: 'responsive' (default) | 'desktop' | 'mobile' (forced, for the /ds showcase).
 */
export function PageHeader({ title, greeting, tabs, primary, secondary, extra, actions, variant = 'responsive', className, titleAs: H = 'h1' }) {
  const desk = variant === 'desktop' ? 'contents' : variant === 'mobile' ? 'hidden' : 'hidden lg:contents'
  const mob = variant === 'desktop' ? 'hidden' : variant === 'mobile' ? 'inline-flex' : 'inline-flex lg:hidden'
  const extras = (Array.isArray(extra) ? extra : extra ? [extra] : []).filter(Boolean)
  const deskItems = actions
    ? Children.toArray(actions).filter(Boolean)
    : [
        secondary && <ActionButton key="s" action={secondary} variant="outline" />,
        primary && <ActionButton key="p" action={primary} variant="default" />,
      ].filter(Boolean)
  const items = [
    ...extras.map((x, i) =>
      isValidElement(x) ? <Fragment key={x.key ?? `x${i}`}>{x}</Fragment> : <ActionButton key={`x${i}`} action={x} variant="outline" size="sm" />,
    ),
    ...deskItems.map((n, i) => (
      <span key={`d${i}`} className={desk}>
        {n}
      </span>
    )),
    primary && (
      <span key="r" className={mob}>
        <RoundPrimary action={primary} />
      </span>
    ),
  ].filter(Boolean)
  // The row exists only where something in it shows: an all-desktop row is display:none below lg (and vice versa),
  // so an empty row never takes a gap slot in the page column. The sr-only h1 is absolutely positioned: no slot either.
  const onDesk = extras.length + deskItems.length > 0
  const onMob = extras.length > 0 || !!primary
  const rowShow =
    tabs || (onDesk && onMob)
      ? 'flex'
      : variant === 'desktop'
        ? onDesk && 'flex'
        : variant === 'mobile'
          ? onMob && 'flex'
          : onDesk
            ? 'hidden lg:flex'
            : onMob && 'flex lg:hidden'
  const row = rowShow && (
    <div data-slot="page-top-row" className={cn(rowShow, 'flex-wrap items-center justify-between gap-3')}>
      {tabs && <div className="min-w-0">{tabs}</div>}
      {items.length > 0 && (
        <ActionGroup className="ms-auto" data-slot="page-actions">
          {items}
        </ActionGroup>
      )}
    </div>
  )
  const h1 = <H className="sr-only">{title}</H>
  if (!greeting)
    return (
      <>
        {h1}
        {row && <div data-slot="page-header" className={cn('contents', className)}>{row}</div>}
      </>
    )
  return (
    <div data-slot="page-header" className={cn('flex flex-col gap-6', className)}>
      {h1}
      <div data-slot="page-greeting" className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {greeting.loading ? (
          <Skeleton className="h-7.5 w-96 max-w-full" />
        ) : (
          <>
            <p className="type-title text-foreground">{greeting.text}</p>
            {greeting.date && <p className="type-body-sm text-muted-foreground">{greeting.date}</p>}
          </>
        )}
      </div>
      {row}
    </div>
  )
}

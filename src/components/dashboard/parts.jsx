import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { StatCard } from '@/components/nabdi/stat-card'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Icon } from '@/components/icons'

/**
 * Small Dashboard compositions of DS parts (map 2.D #1, #8).
 * KpiLink: Stat Card wrapped in a link (Card hover rule shadow-md + DS focus ring; gap 2.D #8 for the design chat).
 */
export function KpiLink({ href, tour, ...props }) {
  return (
    <Link
      href={href}
      data-tour={tour}
      className="group block h-full rounded-xl text-inherit no-underline outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <StatCard {...props} className="transition-shadow group-hover:shadow-md" />
    </Link>
  )
}

/** Content card (rounded-xl border bg-card shadow-sm p-6) with a header: title, subtitle, action at the logical end. */
export function SectionCard({ title, subtitle, action, gap = 'gap-4', className, children, ...props }) {
  return (
    // min-w-0: a grid item may shrink below its rows' content (390: no horizontal overflow).
    <Card className={cn('h-full min-w-0', gap, className)} {...props}>
      {/* Below sm the action drops under the title instead of pushing the card wider. */}
      <CardHeader className="max-sm:has-data-[slot=card-action]:grid-cols-1">
        <CardTitle as="h2">{title}</CardTitle>
        {subtitle && <CardDescription>{subtitle}</CardDescription>}
        {action && <CardAction className="max-sm:col-start-1 max-sm:row-span-1 max-sm:row-start-3 max-sm:mt-3 max-sm:justify-self-start">{action}</CardAction>}
      </CardHeader>
      {children}
    </Card>
  )
}

/** Outline sm link button; `arrow` puts the directional arrow at the logical end (map: icon end, arrow-left-2 in AR). */
export function OutlineLink({ href, icon, arrow, variant = 'outline', tour, children, className }) {
  return (
    <Button variant={variant} size="sm" asChild className={className} data-tour={tour}>
      <Link href={href}>
        {icon && <Icon name={icon} size={16} />}
        {children}
        {arrow && <Icon name="arrow-right-2" size={16} className="rtl:-scale-x-100" />}
      </Link>
    </Button>
  )
}

/** One line, ellipsis (long product / buyer names in rows and 200-wide table cells). */
export function Clip({ max = false, children }) {
  return <span className={cn('block min-w-0 truncate', max && 'max-w-[200px]')}>{children}</span>
}

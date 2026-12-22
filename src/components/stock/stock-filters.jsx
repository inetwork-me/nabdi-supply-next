'use client'

// Filter Bar for the Stock tabs. 1024+: Desktop Filter Bar (search · selects · reset, then results + chips).
// Below 1024 (the 768 frames): Mobile Filter Bar (search + `filter` icon button opening the same selects in a sheet).
import * as React from 'react'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'

/** Search field state that commits to the URL 300 ms after typing stops. */
export function useDebouncedSearch(value, commit) {
  const [text, setText] = React.useState(value ?? '')
  const [seen, setSeen] = React.useState(value ?? '')
  if ((value ?? '') !== seen) {
    setSeen(value ?? '')
    setText(value ?? '')
  }
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const onChange = (e) => {
    const v = typeof e === 'string' ? e : (e?.target?.value ?? '')
    setText(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => commit(v.trim()), 300)
  }
  return { value: text, onChange }
}

/** A filter Select (DS ResponsiveSelect) with an accessible name. `tour` = guided-tour `data-tour` id. */
export function FilterSelect({ label, value, onChange, options, className, tour }) {
  return <ResponsiveSelect aria-label={label} title={label} value={value} onValueChange={onChange} options={options} className={className} data-tour={tour} />
}

/** variant 'desktop' (≥1024) | 'mobile' (<1024). Place each where its frame puts it. */
export function StockFilters({ variant, ...props }) {
  if (variant === 'mobile') return <FilterBar mode="mobile" className="lg:hidden" {...props} />
  return <FilterBar mode="desktop" className="max-lg:hidden" {...props} />
}

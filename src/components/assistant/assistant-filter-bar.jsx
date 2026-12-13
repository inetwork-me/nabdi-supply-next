'use client'

import { FilterBar } from '@/components/nabdi/filter-bar'

/**
 * The DS Filter Bar switches to its mobile layout below md (768), but the Supply 768 frames already use the
 * mobile bar (Search + Filters icon button). Render the desktop bar from lg and the mobile bar below it.
 */
export function AssistantFilterBar(props) {
  return (
    <>
      <div className="max-lg:hidden"><FilterBar {...props} mode="desktop" /></div>
      <div className="lg:hidden"><FilterBar {...props} mode="mobile" /></div>
    </>
  )
}

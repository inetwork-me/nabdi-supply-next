'use client'

import { Direction, Tooltip } from 'radix-ui'

/**
 * App-wide client providers: Radix direction (so menus, sliders, switches mirror in RTL)
 * and one Tooltip provider. The Toaster is mounted next to this in the locale layout.
 */
export function Providers({ dir, children }) {
  return (
    <Direction.Provider dir={dir}>
      <Tooltip.Provider delayDuration={300}>{children}</Tooltip.Provider>
    </Direction.Provider>
  )
}

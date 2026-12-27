'use client'

// Product image (v1.6, DS Service Card / Offer Card Media=Image, Cart Item Thumb=Image, Table Row Show thumb, Image
// Preview thumb). A square box on the card surface with a 1 px border; the picture is contained (the whole box shows,
// never cropped or stretched). Source: the product's own stored image (IndexedDB) → the shared placeholder (seeded
// products, or an image this browser doesn't have) → the category icon tile at the same box size if the file fails.
// The box size and radius come from the caller (className), so heights never change between image and fallback.
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { placeholderSrc } from '@/lib/domain/product-image'
import { useStoredImage } from '@/lib/client/image-store'

/** The src to show for `image` metadata: stored URL · placeholder · undefined while the stored one loads. */
export function useProductImageSrc(image) {
  const stored = useStoredImage(image)
  if (!image) return placeholderSrc()
  if (stored === undefined) return undefined
  return stored ?? placeholderSrc()
}

/**
 * image: the product's image metadata (or null → placeholder). alt: the product name in the page language.
 * icon / iconSize: the category icon fallback. bordered: false where the box sits inside an already bordered band.
 * src: a ready URL (picked file preview) instead of the stored image.
 */
export function ProductImage({ image = null, src: given, alt, icon = 'box', iconSize = 22, bordered = true, lazy = true, className, imgClassName }) {
  const stored = useProductImageSrc(given ? null : image)
  const src = given ?? stored
  const [broken, setBroken] = React.useState(null)
  const failed = broken != null && broken === src
  return (
    <span
      data-slot="product-image"
      data-fallback={failed ? '' : undefined}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden',
        failed ? 'bg-primary-soft text-primary' : cn('bg-card', bordered && 'border border-border'),
        className,
      )}
    >
      {failed ? (
        <Icon name={icon} size={iconSize} />
      ) : (
        src && (
          // eslint-disable-next-line @next/next/no-img-element -- blob: / static-export URLs; next/image can't optimise them
          <img
            src={src}
            alt={alt ?? ''}
            loading={lazy ? 'lazy' : 'eager'}
            decoding="async"
            draggable={false}
            onError={() => setBroken(src)}
            className={cn('size-full object-contain', imgClassName)}
          />
        )
      )}
    </span>
  )
}

'use client'

// Image Preview (v1.6, DS 182:633): the picked or current product image in the product sheet («صورة المنتج»).
// Card surface + border, rounded-lg, p-3 gap-3: square thumb (72 md / 80 xl, image contained) at the start · file name
// (Label sm) + meta (Caption muted; «JPG · 480 KB» or «الصورة الحالية») · stacked Outline sm «غيّر» (gallery) over «شيل»
// (trash), equal width, at the end. Size md = sheet on desktop (400), xl = phones (342). The file name and meta stay LTR.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { ProductImage } from '@/components/nabdi/product-image'

const T = {
  change: { ar: 'غيّر', en: 'Change' },
  remove: { ar: 'شيل', en: 'Remove' },
  changeOf: { ar: 'غيّر صورة {name}', en: 'Change the image of {name}' },
  removeOf: { ar: 'شيل صورة {name}', en: 'Remove the image of {name}' },
}

/**
 * image: stored metadata (shows the stored picture) · src: a ready URL (a just-picked file) · name / meta: the two lines.
 * productName: for alt and the buttons' aria-labels. onChange / onRemove: the two actions. size: 'md' | 'xl'.
 */
export function ImagePreview({ image = null, src, name, meta, productName, onChange, onRemove, size = 'md', disabled, className, changeProps = {}, removeProps = {} }) {
  const locale = useLocale()
  const who = productName || name || ''
  const lbl = (k) => T[k][locale].replace('{name}', who)
  return (
    <div
      data-slot="image-preview"
      data-size={size}
      className={cn('flex w-full items-center gap-3 rounded-lg border border-border bg-card p-3', className)}
    >
      <ProductImage image={image} src={src} alt={who} lazy={false} className={cn('rounded-md', size === 'xl' ? 'size-20' : 'size-[72px]')} imgClassName="p-px" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="block truncate text-start type-label-sm text-foreground"><bdi dir="ltr">{name}</bdi></span>
        {meta && <span className="truncate type-caption text-muted-foreground">{meta}</span>}
      </div>
      <div className="flex shrink-0 flex-col items-stretch gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onChange} disabled={disabled} aria-label={lbl('changeOf')} className="max-md:h-11" {...changeProps}>
          <Icon name="gallery" size={16} />
          {T.change[locale]}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onRemove} disabled={disabled} aria-label={lbl('removeOf')} className="max-md:h-11" {...removeProps}>
          <Icon name="trash" size={16} />
          {T.remove[locale]}
        </Button>
      </div>
    </div>
  )
}

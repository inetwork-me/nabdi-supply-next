import { Skeleton } from '@/components/ui/skeleton'

/**
 * Static loading frame of the Supply shell, with no URL reads, so it can prerender for routes with dynamic params
 * (/stock/products/[id] …), where the pathname is unknown at build time. Same footprint as AppShell:
 * sidebar 256 (≥1024) / rail 64, header 64, content padding.
 */
export function ShellSkeleton() {
  return (
    <div data-slot="shell-skeleton" className="flex min-h-dvh bg-background" aria-busy="true">
      <div className="sticky top-0 h-dvh w-16 shrink-0 border-e border-border bg-card lg:w-64" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-16 items-center gap-4 border-b border-border bg-card px-4 md:px-6 lg:px-8">
          <Skeleton className="h-4 w-40" />
        </div>
        <main className="flex flex-1 flex-col gap-4 p-4 md:p-6 lg:gap-6 lg:p-8">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </main>
      </div>
    </div>
  )
}

import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.js')

// `npm run build:pages` → static export for GitHub Pages (plain files under a base path, data in the browser):
// scripts/build-pages.mjs builds a prepared copy of the app with NEXT_PUBLIC_STATIC_EXPORT=1.
const staticExport = process.env.NEXT_PUBLIC_STATIC_EXPORT === '1'

const css = {
  '*.css': {
    loaders: ['@tailwindcss/turbopack'],
    as: '*.css',
  },
}

/** @type {import('next').NextConfig} */
const nextConfig = staticExport
  ? {
      output: 'export',
      basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
      // /ar/rfq/ → /ar/rfq/index.html (GitHub Pages serves a folder's index.html)
      trailingSlash: true,
      images: { unoptimized: true },
      devIndicators: false,
      // The build copy links node_modules from the repo: let Turbopack see both.
      turbopack: { root: process.env.PAGES_TURBOPACK_ROOT || undefined, rules: css },
    }
  : {
      cacheComponents: true,
      partialPrefetching: true,
      // /settings opens its first section (Company, Figma 3:16) with a real 307 before the streamed shell.
      async redirects() {
        return [{ source: '/:locale(ar|en)/settings', destination: '/:locale/settings/company', permanent: false }]
      },
      turbopack: { rules: css },
    }

export default withNextIntl(nextConfig)

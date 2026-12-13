import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.js')

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // /settings opens its first section (Company, Figma 3:16) with a real 307 before the streamed shell.
  async redirects() {
    return [{ source: '/:locale(ar|en)/settings', destination: '/:locale/settings/company', permanent: false }]
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default withNextIntl(nextConfig)

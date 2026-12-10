/**
 * Deployment to Cloudflare Workers (static assets only, no Worker code), for
 * the cf CLI. Install it first with `npm i -D cf` (Node.js 22.23 or later).
 * `npx cf deploy` runs `vite build`, which renders the page and writes the
 * SEO files (see scripts/seo.ts); set SITE_URL in .env.production first.
 */
import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'phanuwit-portfolio',
    compatibilityDate: '2026-12-11',
    assets: {
      // Unknown addresses get dist/404.html with a real 404 status, never the home page.
      notFoundHandling: '404-page',
    },
    // Uncomment once the domain is on this Cloudflare account:
    // domains: ['example.com'],
  },
})

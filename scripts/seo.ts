/**
 * Build-time SEO for the portfolio. After Vite writes the client build, this
 * renders the page to HTML inside index.html, so crawlers and link previews
 * read the words without running any script, and writes the files around it:
 * structured data, robots.txt, sitemap.xml, llms.txt, a real 404 page and the
 * Cloudflare _headers file.
 *
 * Absolute addresses need the site's address. Set SITE_URL (for example
 * SITE_URL=https://example.com) in the environment or in .env.production.
 * Without it the build still works, and leaves out the canonical link, the
 * preview image and the sitemap rather than guessing an address.
 */
import { readFile, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import react from '@vitejs/plugin-react'
import { build, loadEnv } from 'vite'
import type { Plugin, ResolvedConfig } from 'vite'

type ServerEntry = typeof import('../src/entry-server')

const previewImage = { path: '/og-image.jpg', width: 1200, height: 630, alt: 'Phanuwit Kittirong, Engineering Manager: his name in neon over a city at night.' }

const escapeAttribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** The site's origin from SITE_URL, or undefined when it is not set. */
function readSiteUrl(mode: string, root: string) {
  const value = loadEnv(mode, root, '').SITE_URL?.trim()
  if (!value) return undefined
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`SITE_URL should be the site's https address, such as https://example.com (got ${value}).`)
  }
  return url.origin
}

function structuredData(entry: ServerEntry, site: string | undefined, today: string) {
  const { profile, experiences, education, skillGroups } = entry
  const employer = experiences.find(experience => experience.current && experience.role === profile.title) ?? experiences[0]
  const ids = site && { page: `${site}/`, person: `${site}/#person`, website: `${site}/#website` }
  const person = {
    '@type': 'Person',
    ...(ids && { '@id': ids.person, url: ids.page }),
    name: profile.name,
    givenName: profile.firstName,
    familyName: profile.name.split(' ').slice(1).join(' '),
    jobTitle: profile.title,
    description: profile.summary,
    worksFor: { '@type': 'Organization', name: employer.company },
    alumniOf: { '@type': 'CollegeOrUniversity', name: education.institution },
    hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: education.degree },
    knowsAbout: [...new Set(skillGroups.flatMap(group => group.skills))],
    sameAs: [profile.linkedIn],
  }
  const page = {
    '@type': 'ProfilePage',
    ...(ids && { '@id': `${ids.page}#page`, url: ids.page, isPartOf: { '@id': ids.website } }),
    name: `${profile.name} · ${profile.title}`,
    dateModified: today,
    mainEntity: person,
  }
  const graph = ids ? [page, { '@type': 'WebSite', '@id': ids.website, url: ids.page, name: profile.name, inLanguage: 'en' }] : [page]
  // Escape < so nothing in the data can close the script element early.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
}

function headTags(entry: ServerEntry, site: string | undefined, today: string) {
  const tags: string[] = []
  if (site) {
    const image = `${site}${previewImage.path}`
    tags.push(
      `<link rel="canonical" href="${site}/" />`,
      `<meta property="og:url" content="${site}/" />`,
      `<meta property="og:image" content="${image}" />`,
      `<meta property="og:image:type" content="image/jpeg" />`,
      `<meta property="og:image:width" content="${previewImage.width}" />`,
      `<meta property="og:image:height" content="${previewImage.height}" />`,
      `<meta property="og:image:alt" content="${escapeAttribute(previewImage.alt)}" />`,
    )
  }
  tags.push(`<script type="application/ld+json">${structuredData(entry, site, today)}</script>`)
  return tags.map(tag => `    ${tag}`).join('\n')
}

function llmsText(entry: ServerEntry, site: string | undefined) {
  const { profile, experiences, education, skillGroups, selectedWork } = entry
  const link = (target: string) => (site ? `${site}${target}` : target)
  return [
    `# ${profile.name}`,
    '',
    `> ${profile.summary}`,
    '',
    profile.about,
    '',
    '## Experience',
    '',
    ...experiences.map(experience => {
      const earlier = experience.earlierRole ? ` Before that: ${experience.earlierRole.role} (${experience.earlierRole.period}).` : ''
      return `- **${experience.role}**, ${experience.company} (${experience.period}).${earlier} ${experience.highlights.join(' ')}`
    }),
    '',
    '## Selected work',
    '',
    ...selectedWork.map(work => `- **${work.title}** (${work.company}): ${work.description}`),
    '',
    '## Skills',
    '',
    ...skillGroups.map(group => `- ${group.category}: ${group.skills.join(', ')}`),
    '',
    '## Education',
    '',
    `- ${education.degree}, ${education.institution} (${education.period}). GPA ${education.gpa}.`,
    '',
    '## Links',
    '',
    `- [Portfolio](${link('/')}): the full portfolio, with contact details.`,
    `- [Résumé (PDF)](${link(profile.resume)})`,
    `- [LinkedIn](${profile.linkedIn})`,
    '',
  ].join('\n')
}

function robotsText(site: string | undefined) {
  return ['User-agent: *', 'Allow: /', ...(site ? ['', `Sitemap: ${site}/sitemap.xml`] : []), ''].join('\n')
}

function sitemap(site: string, today: string) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc><lastmod>${today}</lastmod></url>
</urlset>
`
}

/**
 * Response headers for Cloudflare static assets. Hashed bundles never change,
 * so they are cached for a year. Fonts keep their names when their subsets are
 * rebuilt, so they are cached for a day. Once the site has its own domain, the
 * Cloudflare addresses (pages.dev, workers.dev) are kept out of search so the
 * site is not indexed twice. Pages already marks preview deployments noindex.
 */
function headersFile(entry: ServerEntry, site: string | undefined) {
  const rules = [
    ['/assets/*', 'Cache-Control: public, max-age=31536000, immutable'],
    ['/fonts/*', 'Cache-Control: public, max-age=86400, stale-while-revalidate=604800'],
    // The résumé repeats the page; keep search results pointing at the page.
    [entry.profile.resume, 'X-Robots-Tag: noindex'],
    ['/*', 'X-Content-Type-Options: nosniff', 'Referrer-Policy: strict-origin-when-cross-origin'],
  ]
  const host = site && new URL(site).hostname
  if (host && !host.endsWith('.pages.dev') && !host.endsWith('.workers.dev')) {
    rules.push(['https://:project.pages.dev/*', 'X-Robots-Tag: noindex'], ['https://:name.:account.workers.dev/*', 'X-Robots-Tag: noindex'])
  }
  return rules.map(([pattern, ...headers]) => [pattern, ...headers.map(header => `  ${header}`)].join('\n')).join('\n\n') + '\n'
}

/** A small, static page for addresses that do not exist, served with a 404 status. */
function notFoundPage(entry: ServerEntry) {
  const { profile } = entry
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <meta name="theme-color" content="#0a0920" />
    <title>Page not found · ${profile.name}</title>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="stylesheet" href="/fonts/fonts.css" />
    <style>
      :root { color-scheme: dark; }
      * { box-sizing: border-box; }
      body { margin: 0; min-height: 100svh; display: grid; place-items: center; padding: 32px 20px; color: #f1ecff; font: 400 17px/1.6 'Inter Tight', system-ui, sans-serif;
        background: radial-gradient(ellipse at 50% 120%, #3e2470 0%, #110e36 55%, #06051a 100%); }
      main { max-width: 34rem; text-align: center; }
      .code { margin: 0; color: #fff; font: 400 clamp(96px, 22vw, 168px)/1 'Dela Gothic One', system-ui, sans-serif; letter-spacing: .02em;
        text-shadow: 0 0 2px #fff, 0 0 14px #ff4fa8, 0 0 38px #ff4fa8, 0 0 80px rgba(255, 79, 168, .5); }
      h1 { margin: 18px 0 8px; font: 800 clamp(24px, 4.4vw, 32px)/1.25 'M PLUS Rounded 1c', system-ui, sans-serif; }
      p { margin: 0 0 28px; color: #b9b1de; }
      a { display: inline-flex; gap: 12px; align-items: center; padding: 12px 22px; border: 2px solid #45e3ff; border-radius: 999px; color: #c6f6ff; font-weight: 700; text-decoration: none;
        box-shadow: 0 0 14px rgba(69, 227, 255, .45), inset 0 0 12px rgba(69, 227, 255, .25); }
      a:hover, a:focus-visible { background: rgba(69, 227, 255, .14); outline: none; }
      a span { font: 800 14px 'M PLUS Rounded 1c', system-ui, sans-serif; letter-spacing: .12em; color: #45e3ff; }
    </style>
  </head>
  <body>
    <main>
      <p class="code" aria-hidden="true">404</p>
      <h1>This stop isn’t on the line.</h1>
      <p>The page you were looking for has moved, or it never existed.</p>
      <a href="/"><span lang="ja" aria-hidden="true">路線図</span> Back to ${profile.name}’s portfolio <span aria-hidden="true">→</span></a>
    </main>
  </body>
</html>
`
}

/** Builds the server entry into a scratch folder and loads it. */
async function loadServerEntry(config: ResolvedConfig, scratch: string): Promise<ServerEntry> {
  await build({
    configFile: false,
    root: config.root,
    mode: config.mode,
    logLevel: 'warn',
    plugins: [react()],
    build: { ssr: 'src/entry-server.tsx', outDir: scratch, emptyOutDir: true, copyPublicDir: false, minify: false },
  })
  const file = (await readdir(scratch)).find(name => /^entry-server\.m?js$/.test(name))
  if (!file) throw new Error(`The server entry was not built into ${scratch}.`)
  return import(`${pathToFileURL(path.join(scratch, file)).href}?t=${Date.now()}`)
}

export function seo(): Plugin {
  let config: ResolvedConfig
  return {
    name: 'portfolio:seo',
    apply: 'build',
    configResolved(resolved) { config = resolved },
    async closeBundle() {
      if (this.environment.name !== 'client') return
      const outDir = path.resolve(config.root, this.environment.config.build.outDir)
      const site = readSiteUrl(config.mode, config.root)
      // The build machine's local date, as YYYY-MM-DD.
      const today = new Date().toLocaleDateString('sv-SE')
      const scratch = path.join(config.root, 'node_modules/.cache/prerender')
      const entry = await loadServerEntry(config, scratch)

      const indexFile = path.join(outDir, 'index.html')
      const template = await readFile(indexFile, 'utf8')
      const mount = '<div id="root"></div>'
      if (!template.includes(mount) || !template.includes('</head>')) throw new Error(`${indexFile} has no empty ${mount} to render into.`)
      // The font faces are small and their addresses absolute, so they go into
      // the page itself: one less request before the first paint.
      const fontLink = '<link rel="stylesheet" href="/fonts/fonts.css" />'
      const fontFaces = (await readFile(path.join(outDir, 'fonts/fonts.css'), 'utf8')).trim()
      const html = template
        .replace(fontLink, () => `<style>\n${fontFaces}\n    </style>`)
        .replace('</head>', () => `${headTags(entry, site, today)}\n  </head>`)
        .replace(mount, () => `<div id="root">${entry.render()}</div>`)

      await Promise.all([
        writeFile(indexFile, html),
        writeFile(path.join(outDir, '404.html'), notFoundPage(entry)),
        writeFile(path.join(outDir, 'robots.txt'), robotsText(site)),
        writeFile(path.join(outDir, 'llms.txt'), llmsText(entry, site)),
        writeFile(path.join(outDir, '_headers'), headersFile(entry, site)),
        site ? writeFile(path.join(outDir, 'sitemap.xml'), sitemap(site, today)) : rm(path.join(outDir, 'sitemap.xml'), { force: true }),
      ])
      await rm(scratch, { recursive: true, force: true })

      const size = (Buffer.byteLength(html) / 1024).toFixed(1)
      config.logger.info(`\nseo: rendered index.html (${size} kB) and wrote 404.html, robots.txt, llms.txt, _headers${site ? `, sitemap.xml for ${site}` : ''}`)
      if (!site) config.logger.warn('seo: SITE_URL is not set, so the canonical link, preview image and sitemap were left out. Set it before deploying.')
    },
  }
}

# Phanuwit Kittirong — portfolio

A React + TypeScript + Vite portfolio set in a Japanese city at night: neon signs, power lines, a train line and a skyline at dusk. The content is Phanuwit's résumé.

## Run locally

```sh
npm install
npm run dev
```

The development server runs at `http://127.0.0.1:5173` by default.

```sh
npm run typecheck
npm run build
npm run preview
```

The production build is a static site in `dist/`, with the page already rendered into `index.html` (see [Search and sharing](#search-and-sharing)). Node.js 22.12+ is supported by the installed Vite version.

## Content

Edit `src/data/profile.ts` for the contact information, employment history, skills, selected professional work, and education. Introductory and supporting copy is in `src/App.tsx`. The downloadable résumé is `public/Phanuwit-Kittirong-Resume.pdf`.

Selected work describes actual product areas in the résumé. The site does not invent personal project names, demo links, or a GitHub profile.

## The city

The page scrolls vertically through seven lit panels, numbered 01–07:

1. **Introduction**: name in neon, power lines and a pole, and a cluster of signs hanging from a building: a pink neon tube, two lightboxes and a red lantern.
2. **About**: a short statement, current and past work, and the degree as a train ticket stamped with the GPA.
3. **Experience**: each role is a station on one train line, newest first, with a train running up the track.
4. **Selected work**: four shopfronts on one street, each lit by its own sign, divided by utility poles.
5. **Honours**: awards in neon rings, beside teaching and mentorship and a glowing vending machine.
6. **Skills**: an LED departure board, one track per skill area, with a scrolling ticker.
7. **Contact**: a skyline at dusk with a lattice tower and an OPEN sign.

The city behind every panel and on Contact is drawn on a canvas by `src/components/City.tsx` and `src/components/city-art.ts`, in the same style as the rest: buildings with a shaded front, a lit side and a rim of light, roof tanks, air conditioners, antennas and billboards, windows lit floor by floor, cel-shaded clouds, a crescent moon at night, a lattice tower at dusk and Fuji and a pagoda in the morning. The things on the pages are drawn like an anime background: inked outlines, two-tone cel shading with tinted shadows, a rim of light from the neon (or the low sun by day) and small lived-in details. No image files are used for any of it.

- The name on the first page and "Let's talk." on the last are SVG titles drawn by `src/components/TitleArt.tsx`: extruded, outlined and cel-shaded, with a sheen that runs across them now and then. The words are real text inside the SVG, so they can still be read and indexed.
- The vending machine is one inline SVG in `src/play/vending-art.tsx`, with glare on the glass, a recycling bin beside it and streaked reflections on the wet pavement.
- The building the cover's signs hang from, the red paper lantern, the torii (with its rope and paper streamers) and the stone lantern are SVG in `src/play/intro.tsx`. The neon board, lightbox cases and steel arms of the signs, the poles and the nobori banners are CSS.
- The shrine's grounds by day are SVG in `src/play/shrine-art.tsx`: a hall through the gate, an autumn grove and a sacred tree in ginkgo gold, maple orange and ember red, a stone fence, gravel strewn with fallen leaves, a stone approach and the street the utility pole stands on. The drawing uses the torii's own coordinates, and `morning.css` sizes it all from the box with container units, so the gate, its ground and the banners' poles meet at every screen size. Leaf clumps and cedar crowns are drawn once and placed with `<use>`.
- The cat (`src/play/cat.tsx`), the train (`src/play/pages.tsx`) and the omikuji box, rack and roof (`src/play/honours.tsx`) are SVG.

## Motion

- **Snap and fold.** Each panel snaps into place. Between two panels the outgoing one tips back on its top edge and the incoming one rises flat, darkening as it folds. The fold is a scroll-driven CSS animation (`.sheet` in `src/tokyo.css`), so the browser turns the page in the same frame as it scrolls; browsers without scroll-driven animations get the same fold from `src/hooks/use-folios.ts`, which otherwise only tracks the page in view. The page numbers and contents follow that page without redrawing the rest of the site. One wheel step, PageDown, Space or arrow key moves one panel.
- **Opening.** On desktop a shop shutter marked OPEN rolls up. Any scroll, key or tap skips it.
- **Reveals.** Neon signs flicker on, stations slide in, the ticket stamp presses down, wires draw themselves and the departure board types its rows (`src/hooks/use-reveal.ts`, `src/tokyo.css`).
- **Ambient.** Windows twinkle, the tower beacon blinks, the lantern sways and the ON AIR tag pulses.
- **Navigation.** The numbers in the right margin and the Contents route map jump to any panel. Each panel has its own address, such as `#experience`.
- **Small screens and reduced motion.** Narrow or short viewports lay the panels flat in one column with gentle snapping. With reduced motion there is no opening, no fold and no reveal: everything is shown at once.

## Morning and night

The AM / PM button in the top bar switches between the neon city at night and a shrine in the morning: a torii with nobori banners and a stone lantern, Mount Fuji and a pagoda in the morning haze, and vermilion, indigo and ink in place of neon. On desktop a morning visit opens with sliding shoji doors (Welcome) instead of the shop shutter.

- The theme is `<html data-theme>`. A script in `index.html` sets it before the first paint, from the visitor's saved choice or else their system's light or dark setting, so the page never flashes the wrong one. `src/hooks/use-theme.ts` switches it and saves the choice.
- Both versions of each scene are in the page and the stylesheet shows one (`.night-only`, `.morning-only`), so switching moves nothing: the layout and the scroll position stay put. Morning light spreads out from the button (a View Transition); browsers without View Transitions, and visitors who prefer reduced motion, switch at once.
- Every page has a morning version. The train ticket becomes a wooden ema plaque with the GPA as a red hanko seal; the neon line becomes a local railway on wooden sleepers with a cream-and-vermilion first train; the shop signs become noren curtains; the neon rings become ensō brush circles and the vending machine an omikuji stand with a GREAT fortune drawn; the departure board becomes a wooden notice board; and the contact page looks over the city in the late-morning light. The Contents route map and the Ask guide have a paper look too.
- Morning styles live in `src/morning.css`. The neon colour variables keep their names and take vermilion, indigo, ochre and plum values by day.
- Each morning piece takes exactly the room of the night piece it replaces (same box sizes and line heights, a greeting and subtitle as long as the night's, roofs and gables drawn outside the box), so no text moves when the theme changes, on desktop or on a phone. Keep it that way when changing either side.

## Things to play with

Every page has a small toy, built with canvas, CSS and the Web Animations API (no game library). Each one is a real button or has one, so it works from the keyboard too.

| Page | Night | Morning |
|---|---|---|
| 01 Introduction | Tap the red lantern to swing it, poke a sign to make it flicker, run the pointer across the wires to pluck them | Light the stone lantern, flap the nobori banners |
| 02 About | Punch holes in the train ticket | Press red seals onto the ema plaque |
| 03 Experience | Tap a station or its card: the train runs there and that job's card lights up | The same, on the morning local line |
| 04 Selected work | Pet the street cat; it hops between shop signs | The same cat, in daylight colours |
| 05 Honours | Buy a drink; four sevens wins a second one | Shake the omikuji box; tie a bad fortune to the rack |
| 06 Skills | Call a train to a track: the row flips and the ticker announces it | The same, on the notice board |
| 07 Contact | Tap the sky for fireworks, flip the OPEN / CLOSED sign | Tap the sky to put up a flock of pigeons (drawn in 3D in `src/play/birds.ts`) |

- **Stamp rally:** the first time a toy is used it earns that page's stamp (LAMP SEAL RAIL CAT LUCK TECH SKY). A short toast shows each one, the card in Contents keeps count, and all seven set off a show on the contact page. Stamps are kept in `localStorage` (`phanuwit-stamps`); "Start again" in the card clears them. A pulsing ring marks each toy until its stamp is collected.
- **Sound effects** are synthesised with Web Audio (`src/play/sfx.ts`) and play only while Sound is on.
- With reduced motion the toys still work and still earn stamps, but nothing swings, flies or flips.
- The toys live in `src/play/` and `src/play.css`. Their first render is the same on the server and in the browser; anything random happens only after a tap.

## Other features

- Sound is a lo-fi track, "Lofi Beat to Study" by vividillustrate from Pixabay (Pixabay Content License, no credit required). It is downloaded only when a visitor hovers over or switches on Sound, fades in, loops without a gap and pauses while the tab is hidden. `src/assets/audio/lofi-night.mp3` is 32 bars of it (96 s at 80 BPM) with the last bar's reverb folded over the start, made with ffmpeg; `src/hooks/use-ambient-audio.ts` explains the loop points.
- The Ask guide answers questions from the résumé with fixed answers. It does not call an AI service, send messages, or need an API key.
- Email, telephone, LinkedIn, résumé download and copying the email address all work.

## Search and sharing

`npm run build` renders the whole page into `dist/index.html`, so search engines, AI crawlers and link previews read the words without running any script; the browser then picks the page up (`hydrateRoot`) instead of drawing it again. `scripts/seo.ts` is the Vite plugin that does this. It also:

- adds the canonical link, Open Graph tags and the 1200×630 preview image `public/og-image.jpg`;
- adds JSON-LD structured data (`ProfilePage`, `Person`, `WebSite`) built from `src/data/profile.ts`, so it never drifts from the page;
- writes `robots.txt`, `sitemap.xml`, `llms.txt` (a plain-text summary for AI assistants), a static `404.html` and Cloudflare's `_headers` (long caching for hashed bundles, `noindex` on the résumé PDF and, once the site has its own domain, on the `pages.dev` address);
- inlines the small font-face stylesheet, one request fewer before the first paint.

The first panel lights up by CSS alone (`data-lit`), so its text is on screen from the first paint, before the script runs.

Absolute addresses need the site's address, `SITE_URL` in `.env.production` (or in the build environment). Without it the build warns and leaves out the canonical link, preview image and sitemap instead of guessing.

If you change the name, title or look of the first panel, retake `public/og-image.jpg`: a 1200×630 screenshot of the first panel with the top bar and Ask button hidden.

### Deploying to Cloudflare Pages

The site is the Cloudflare Pages project `phanuwit-k`, at https://phanuwit-k.pages.dev. Pages is connected to this GitHub repository: every push to `main` builds and deploys the site, and other branches get preview addresses (Pages marks previews `noindex`).

| Pages build setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Production branch | `main` |

`SITE_URL` comes from `.env.production`, which is committed because it is not a secret. If the site moves to its own domain, change it there; the build then also marks the `pages.dev` address `noindex` in `_headers`, so search engines index only the domain. Unknown addresses get `404.html` with a real 404 status, because Pages serves that file when it exists.

After the first deploy:

1. Verify the site in Google Search Console and submit `/sitemap.xml`; import the site into Bing Webmaster Tools.
2. Turn on Crawler Hints, which tells Bing and other IndexNow engines when the site changes.
3. Check Security → Bots: if AI crawlers are blocked, assistants such as ChatGPT and Perplexity cannot read the site.
4. Put the site's address on LinkedIn and anywhere else you have a profile. Links from your own profiles matter most for ranking on your name.

## Fonts

The words are English. Headings and signs are set in Stick, a Japanese face whose Latin letters are built from katakana strokes (`--sign` in `src/tokyo.css`). Katakana appears only where it spells out an English word or the name: the hanging signs and banners, the degree, the skill areas and the OPEN / CLOSED sign.

Stick, Dela Gothic One, M PLUS Rounded 1c, DotGothic16 and Inter Tight are self-hosted under the SIL Open Font License. The Japanese files are subsets that contain only the katakana the page uses; if you add more, regenerate those subsets or the new characters fall back to a system font. Provenance and license notices are in `public/fonts/`.

No backend is required.

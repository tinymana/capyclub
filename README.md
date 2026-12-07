# Capy Club

The homepage for the Capy games from Tiny Mana Studios. Kids pick a game and press **Play**, which opens that game's own site. CAPY KART, CAPY FISH and CAPY CAFE each stay on their own site; CAPY DRAW and CAPY BEAT show as Coming Soon.

Live address: **https://capyclub.games/** (once published). It's a small static site: plain HTML and CSS built by a short Node script. There are no accounts, no database and no client-side JavaScript. All paths are relative, so it works at the root of a domain or under a project subdirectory like `https://tinymana.github.io/capyclub/`.

## Run it locally

Needs Node 20 or newer. There are no runtime dependencies.

```bash
npm run preview          # builds dist/ and serves it at http://localhost:4173/
npm run preview:subdir   # same, but under http://localhost:4173/capyclub/ (like GitHub Pages)
```

To preview on a phone or iPad on the same Wi‑Fi, open `http://<your-computer's-LAN-IP>:4173/`.

## Edit the games

Everything about the games lives in **`src/games.js`**: title, description, status, destination URL, artwork and scene. Cards appear in the order they're listed.

**Change a destination:** edit the game's `url`. It must be the game's own published `https://` address (not a GitHub repo link, `#` or a placeholder domain). The build stops with a clear message if it isn't.

Current destinations:

| Game | URL |
| --- | --- |
| CAPY KART | `https://www.capykart.com/play/` |
| CAPY FISH | `https://tinymana.github.io/Capyfish/play/` |
| CAPY CAFE | `https://tinymana.github.io/Capycafe/play/` |

If a playable game has an empty `url`, it stays in **Play now** with a "Link unavailable" message, so it never looks like a Coming Soon game.

**Launch a Coming Soon game:** change its `status` from `'coming-soon'` to `'playable'` and fill in `url`. Add `art` too if you have a logo.

## Replace artwork

| What | File | Notes |
| --- | --- | --- |
| Hero scene | `src/assets/brand/world-800.webp`, `-1280`, `-1672` | 16:9 key art without a wordmark. Keep all three sizes. |
| Capy Club logo | `src/assets/brand/capy-club-logo-360.webp`, `-640` | Transparent; this is the page heading (alt text "Capy Club"). |
| Game logos | `src/assets/games/<id>-logo.webp` | Transparent; point the game's `art` at the file. Any shape fits the card. |
| Card scenes | `src/assets/scenes/<id>.svg` | Racetrack, pond, smoothie stand, drawing nook and music stage. Swap for any SVG, WebP or PNG and update `scene`. |
| Icons | `src/assets/brand/favicon.png`, `apple-touch-icon.png` | 64px and 180px. |
| Share preview | `src/assets/brand/og-image.jpg` | 1200×630, shown when the link is shared in messages and chats. |

Coming Soon cards with no `art` show a simple icon (in `scripts/registry.mjs`); setting `art` replaces it. Export new images as WebP around 640px wide for logos and keep them small. The page reads image sizes from the files, so there's nothing else to update.

Fonts: headings use Lilita One (SIL Open Font License, included in `src/assets/fonts/`).

## Checks

```bash
npm test              # registry and built-page checks (no browser needed)
npm run check:layout  # browser checks at phone, tablet and desktop sizes
npm run check         # both
```

`npm test` checks that the five games are listed in order with exact names, URLs are real `https://` game addresses, Play links open in the same tab and name their game, Coming Soon cards have nothing to click, missing URLs show "Link unavailable", and every asset path is relative and exists.

`npm run check:layout` serves the site under `/capyclub/` and, at iPhone SE (320), iPhone portrait (390), iPad mini portrait (744) and landscape (1133), and desktop (1440) widths, checks for sideways overflow, broken images, 44px+ Play buttons, keyboard order and visible focus, that tapping each card opens the right game in the same tab, and that Coming Soon cards go nowhere. It also checks that reduced motion turns animations off. Screenshots go to `checks/screenshots/`. It needs Playwright's Chromium the first time: `npm install && npx playwright install chromium`.

## Publish

The site builds to `dist/`, which is what gets published.

**GitHub Pages at capyclub.games:**

The site's address is **https://capyclub.games/**. `src/CNAME` holds the domain and the build copies it into `dist/`. The canonical link and share-preview tags in `src/index.html` use the same address, so update all three together if the domain ever changes.

One-time setup:

1. **Verify the domain** (recommended, protects against takeover): GitHub → your account or the tinymana organization → Settings → Pages → Add a domain → `capyclub.games`, then add the TXT record GitHub shows at your domain registrar.
2. **DNS at your registrar:**

   | Type | Host | Value |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | AAAA | `@` | `2606:50c0:8000::153` |
   | AAAA | `@` | `2606:50c0:8001::153` |
   | AAAA | `@` | `2606:50c0:8002::153` |
   | AAAA | `@` | `2606:50c0:8003::153` |
   | CNAME | `www` | `tinymana.github.io` |

   With the `www` record in place, www.capyclub.games redirects to capyclub.games.
3. Repo **Settings → Pages → Source: GitHub Actions**, then set **Custom domain** to `capyclub.games`. Once the DNS check passes and the certificate is issued (DNS can take up to 24 hours), tick **Enforce HTTPS**.

To publish: **Actions → Publish to GitHub Pages → Run workflow.** It runs the tests, builds and deploys. The workflow runs only when started by hand; to publish on every push to `main`, add a `push` trigger in `.github/workflows/pages.yml` (see the comment at the top).

**Any other static host:** run `npm run build` and upload `dist/`.

## Project layout

```
src/games.js            the game registry (edit this)
src/index.html          page template; game cards are inserted at <!-- GAMES -->
src/styles.css          all styles
src/assets/             artwork, scenes, fonts, icons
scripts/build.mjs       builds dist/
scripts/registry.mjs    registry checks and card HTML
scripts/serve.mjs       local preview server
scripts/check-layout.mjs  browser checks
tests/                  npm test
```

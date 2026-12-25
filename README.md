# Capy Club

The homepage for the Capy games from Tiny Mana Studios. Kids pick a game and press **Play**, which opens that game's own site. CAPY KART, CAPY FISH, CAPY CAFE, CAPY MART, CAPY DIRT and CAPY FARM each stay on their own site; CAPY DRAW, CAPY BEAT and CAPY TYPE show as Coming Soon.

Live address: **https://www.capyclub.games/** (capyclub.games redirects there). It's a small static site: plain HTML and CSS built by a short Node script. There are no accounts and no sign-ups. The only scripts are the Watch button for the show and the small Capy Hugs counter. All paths are relative, so it works at the root of a domain or under a project subdirectory like `https://tinymana.github.io/capyclub/`.

## Run it locally

Needs Node 20 or newer. There are no runtime dependencies.

```bash
npm run preview          # builds docs/ and serves it at http://localhost:4173/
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
| CAPY MART | `https://tinymana.github.io/KapyMart/play/` |
| CAPY DIRT | `https://tinymana.github.io/CapyDirt/play/` |
| CAPY FARM | `https://tinymana.github.io/Capy-Farm/play/` |

If a playable game has an empty `url`, it stays in **Play now** with a "Link unavailable" message, so it never looks like a Coming Soon game.

**Launch a Coming Soon game:** change its `status` from `'coming-soon'` to `'playable'` and fill in `url`. Add `art` too if you have a logo.

## Add an episode of the show

"Watch the show" sits between Play now and Coming soon. Episodes live in **`src/episodes.js`**, newest first on the page. The videos play from this site, not YouTube, so there are no ads or suggested videos.

1. Export the episode for the web (this keeps full HD at roughly 15 to 20 MB a minute):
   `ffmpeg -i episode.mp4 -c:v libx264 -preset slow -crf 25 -maxrate 3M -bufsize 6M -profile:v high -pix_fmt yuv420p -g 48 -c:a aac -b:a 128k -movflags +faststart episode-2.mp4`
2. Put `episode-2.mp4`, a 1280x720 `episode-2.webp` picture and `episode-2.en.vtt` captions in `src/assets/episodes/`.
3. Add an entry to `src/episodes.js`, then build, check and push.

GitHub Pages is meant for sites up to 1 GB and about 100 GB of downloads a month, which is roughly 2,800 full views of a 35 MB episode. If the show outgrows that, move the videos to a video host.

## Replace artwork

| What | File | Notes |
| --- | --- | --- |
| Page background | `src/assets/brand/world-800.webp`, `-1280`, `-1672` | 16:9 world art without a wordmark, shown behind the whole page. Keep all three sizes. |
| Capy Club logo | `src/assets/brand/capy-club-logo-360.webp`, `-640` | Transparent; this is the page heading (alt text "Capy Club"). |
| Game logos | `src/assets/games/<id>-logo.webp` | Transparent; point the game's `art` at the file. Any shape fits the card. |
| Card backgrounds | `src/assets/scenes/<id>-start.webp` (Kart, Fish, Café, Mart), `draw.svg`, `beat.svg` | Kart, Fish and Café use their start-screen art (960×600, no menu buttons); Mart uses its storefront art. Point the game's `scene` at a new file to swap it. The logo position on each tile is set by `--logo-x`, `--logo-y` and `--logo-w` in `src/styles.css`. |
| Icons | `src/assets/brand/favicon.png`, `apple-touch-icon.png` | 64px and 180px. |
| Share preview | `src/assets/brand/og-image.jpg` | 1200×630, shown when the link is shared in messages and chats. |

Coming Soon cards with no `art` show a simple icon (in `scripts/registry.mjs`); setting `art` replaces it. Export new images as WebP around 640px wide for logos and keep them small. The page reads image sizes from the files, so there's nothing else to update.

Fonts: headings use Lilita One (SIL Open Font License, included in `src/assets/fonts/`).

## Capy Hugs counter

The heart counter at the bottom of the page counts one hug per browser per day (a date in the browser's local storage stops repeat counting on refresh) and shows the total. The total lives in the studio's Supabase project **tiny-mana-jams**, in the one-row table `capyclub_hugs`. The page can only call two functions, `capyclub_hug()` (add one and return the total) and `capyclub_hug_count()` (read the total); it can't read or change the table directly. Nothing about the visitor is sent or stored. If Supabase can't be reached, the counter simply stays hidden. The script and its public (publishable) key are at the end of `src/index.html`.

To reset or set the total, run in the Supabase SQL editor: `update public.capyclub_hugs set hugs = 0 where id = 1;`

## Checks

```bash
npm test              # registry and built-page checks (no browser needed)
npm run check:layout  # browser checks at phone, tablet and desktop sizes
npm run check         # both
```

`npm test` checks that the games are listed in order with exact names, URLs are real `https://` game addresses, Play links open in the same tab and name their game, Coming Soon cards have nothing to click, missing URLs show "Link unavailable", and every asset path is relative and exists.

`npm run check:layout` serves the site under `/capyclub/` and, at iPhone SE (320), iPhone portrait (390), iPad mini portrait (744) and landscape (1133), and desktop (1440) widths, checks for sideways overflow, broken images, 44px+ Play buttons, keyboard order and visible focus, that tapping each card opens the right game in the same tab, and that Coming Soon cards go nowhere. It also checks that reduced motion turns animations off. Screenshots go to `checks/screenshots/`. It needs Playwright's Chromium the first time: `npm install && npx playwright install chromium`.

## Publish

The built site lives in **`docs/`** on `main`, and GitHub Pages publishes that folder directly. There's no publishing workflow to run.

**To publish a change:** edit, run `npm run build`, then commit and push, including `docs/`. GitHub updates www.capyclub.games a minute or two later. `npm test` fails if `docs/` is out of date with `src/`, so a forgotten build gets caught.

**Pages settings (one time):** Settings → Pages → Build and deployment → Source: **Deploy from a branch**, Branch: **main**, Folder: **/docs**. Custom domain: `www.capyclub.games`, with **Enforce HTTPS** ticked.

The address is **https://www.capyclub.games/**; capyclub.games and tinymana.github.io/capyclub redirect there. `src/CNAME` (copied into `docs/`) and the canonical and share-preview tags in `src/index.html` use the same address, so change them together if the domain ever changes.

DNS at the registrar: four A records for `@` (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`), optional AAAA records for `@` (`2606:50c0:8000::153` to `2606:50c0:8003::153`), and a CNAME for `www` pointing at `tinymana.github.io`. Verify the domain under your account or organization's Settings → Pages to protect it from takeover.

**Any other static host:** run `npm run build` and upload `docs/`.

## Project layout

```
src/games.js            the game registry (edit this)
src/index.html          page template; game cards are inserted at <!-- GAMES -->
src/styles.css          all styles
src/assets/             artwork, scenes, fonts, icons
scripts/build.mjs       builds docs/ (the published site)
scripts/registry.mjs    registry checks and card HTML
scripts/serve.mjs       local preview server
scripts/check-layout.mjs  browser checks
tests/                  npm test
```

// Browser checks for the built site (run `npm run build` first, or use `npm run check:layout`).
// Serves docs/ under /capyclub/ like GitHub Pages, then at each screen size checks:
// no sideways overflow, all images load, touch-sized Play controls, keyboard order,
// Coming Soon cards have nothing focusable, and each Play link opens its game in the same tab.
// Screenshots go to checks/screenshots/.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
import { games } from '../src/games.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shots = join(root, 'checks', 'screenshots');
mkdirSync(shots, { recursive: true });

const VIEWPORTS = [
  ['iphone-se', 320, 568],
  ['iphone-portrait', 390, 844],
  ['ipad-mini-portrait', 744, 1133],
  ['ipad-mini-landscape', 1133, 744],
  ['ipad-landscape', 1180, 820],
  ['ipad-landscape-small', 1024, 768],
  ['ipad-portrait', 820, 1180],
  ['iphone-sideways', 844, 390],
  ['desktop', 1440, 900],
];

const playable = games.filter((g) => g.status === 'playable');
const linked = playable.filter((g) => g.url);

const { server, url } = await startServer({ port: 0, base: '/capyclub/' });
const browser = await chromium.launch(process.env.PW_CHROME_PATH ? { executablePath: process.env.PW_CHROME_PATH } : {});
const failures = [];

// Taps the middle of an element the way a finger would (the card's Play link covers the whole card).
async function tapCenter(page, selector) {
  const el = page.locator(selector);
  await el.scrollIntoViewIfNeeded();
  const box = await el.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}
const fail = (msg) => failures.push(msg);

try {
  for (const [name, width, height] of VIEWPORTS) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 900 });
    // Stand-in pages for the games: the container can't reach the live sites, so record where the link goes.
    await page.route(/^https:\/\/(?!localhost)/, (route) =>
      route.fulfill({ contentType: 'text/html', body: '<title>game</title>' }),
    );
    // Stand-in for the Capy Hugs counter (registered last, so it wins over the catch-all above).
    await page.route(/supabase\.co\/rest\/v1\/rpc\/capyclub_hug/, (route) =>
      route.fulfill({ contentType: 'application/json', body: '1234' }),
    );
    const bad = [];
    page.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 30));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState('networkidle');
    if (bad.length) fail(`${name}: failed requests ${bad.join(', ')}`);

    const report = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const overflow = [...document.querySelectorAll('body *')]
        .filter((el) => !el.closest('.visually-hidden') && !el.closest('.backdrop'))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > vw + 0.5 || r.left < -0.5);
        })
        .map((el) => el.className || el.tagName);
      const broken = [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
      const buttons = [...document.querySelectorAll('.play-button')].map((b) => b.getBoundingClientRect().height);
      const soonFocusable = document.querySelectorAll('.card--soon a, .card--soon button, .card--soon [tabindex]').length;
      const playTops = [...document.querySelectorAll('.games--playable .card')].map((c) => {
        const r = c.getBoundingClientRect();
        return [Math.round(r.top), Math.round(r.left)];
      });
      return { scrollWidth: document.documentElement.scrollWidth, vw, overflow, broken, buttons, soonFocusable, playTops };
    });
    const hugs = await page.locator('.hugs').innerText().catch(() => '');
    if (!hugs.includes('1,234') || !hugs.includes('Capy Hugs')) fail(`${name}: Capy Hugs counter did not show (got "${hugs}")`);
    if (report.scrollWidth > report.vw) fail(`${name}: page scrolls sideways (${report.scrollWidth} > ${report.vw})`);
    if (report.overflow.length) fail(`${name}: elements past the edge: ${report.overflow.join(', ')}`);
    if (report.broken.length) fail(`${name}: images did not load: ${report.broken.join(', ')}`);
    if (report.buttons.some((h) => h < 44)) fail(`${name}: a Play button is shorter than 44px`);
    if (report.soonFocusable) fail(`${name}: Coming Soon cards contain focusable elements`);
    // Visual order must match reading order: each card is below, or on the same row and to the right of, the last.
    for (let i = 1; i < report.playTops.length; i++) {
      const [t0, l0] = report.playTops[i - 1];
      const [t1, l1] = report.playTops[i];
      if (!(t1 > t0 + 5 || (Math.abs(t1 - t0) <= 5 && l1 > l0))) fail(`${name}: playable cards out of reading order`);
    }

    // Keyboard: Tab should reach exactly the Play links, in registry order.
    const tabbed = [];
    for (let i = 0; i < linked.length + 2; i++) {
      await page.keyboard.press('Tab');
      tabbed.push(
        await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body || el.closest('.watch')) return null;
          const style = getComputedStyle(el);
          return { name: el.textContent.trim(), href: el.getAttribute('href'), outline: style.outlineStyle !== 'none' };
        }),
      );
    }
    // Stop where focus wraps back around to the first link.
    const focused = [];
    for (const f of tabbed.filter(Boolean)) {
      if (focused.length && f.href === focused[0].href) break;
      focused.push(f);
    }
    const expected = linked.map((g) => `Play ${g.title}`);
    const got = focused.map((f) => f.name);
    if (JSON.stringify(got.slice(0, expected.length)) !== JSON.stringify(expected) || got.length !== expected.length)
      fail(`${name}: keyboard order ${JSON.stringify(got)} expected ${JSON.stringify(expected)}`);
    if (focused.some((f) => !f.outline)) fail(`${name}: a focused Play link has no visible outline`);
    await page.screenshot({ path: join(shots, `${name}.png`), fullPage: true });

    // The show: one big Watch button that starts the video on this page.
    const watch = page.locator('.watch-button').first();
    const watchBox = await watch.boundingBox();
    if (!watchBox || watchBox.height < 60) fail(`${name}: Watch button is shorter than 60px`);
    await tapCenter(page, '.episode__screen >> nth=0');
    const playing = await page
      .waitForFunction(() => { const v = document.querySelector('.episode__video'); return !v.paused && v.currentTime > 0.2; }, null, { timeout: 15000 })
      .then(() => true, () => false);
    if (!playing) fail(`${name}: the episode did not start (the check needs a browser that plays H.264, such as Chrome)`);
    if (await watch.isVisible()) fail(`${name}: Watch button still covers the video while it plays`);
    if (page.url() !== url) fail(`${name}: watching left the page`);

    // Each Play link opens its own game in the same tab (tap/click anywhere on the card works too).
    for (const g of linked) {
      await page.goto(url, { waitUntil: 'networkidle' });
      const before = browser.contexts().reduce((n, c) => n + c.pages().length, 0);
      await Promise.all([page.waitForURL(g.url), tapCenter(page, `.card--${g.id} .card__scene`)]);
      const after = browser.contexts().reduce((n, c) => n + c.pages().length, 0);
      if (page.url() !== g.url) fail(`${name}: ${g.title} went to ${page.url()}`);
      if (after !== before) fail(`${name}: ${g.title} opened a new tab`);
    }
    // Coming Soon and unavailable cards go nowhere when tapped.
    await page.goto(url, { waitUntil: 'networkidle' });
    for (const g of games.filter((x) => x.status === 'coming-soon' || !x.url)) {
      await tapCenter(page, `.card--${g.id}`);
      await page.waitForTimeout(150);
      if (page.url() !== url) fail(`${name}: tapping ${g.title} navigated to ${page.url()}`);
    }
    await page.close();
    console.log(`${name.padEnd(20)} ${width}x${height}  ok so far`);
  }

  // Reduced motion: no animations run.
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto(url, { waitUntil: 'networkidle' });
  const running = await page.evaluate(() => document.getAnimations().length);
  if (running) fail(`reduced motion: ${running} animations still running`);
  await page.close();
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(`\n${failures.length} problem(s):\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log(`\nAll layout and link checks passed. Screenshots: ${shots}`);

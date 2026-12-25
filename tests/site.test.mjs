import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { games } from '../src/games.js';
import { episodes } from '../src/episodes.js';
import { urlProblem, validateEpisodes, validateGames } from '../scripts/registry.mjs';
import { build } from '../scripts/build.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');

const EXPECTED = [
  ['CAPY KART', 'playable', 'Race your capybara around colorful tracks.'],
  ['CAPY FISH', 'playable', 'Cast a line with friends and see who lands the biggest fish.'],
  ['CAPY CAFE', 'playable', 'Blend smoothies, serve customers, and decorate your café.'],
  ['CAPY MART', 'playable', 'Scan the groceries, make change, and race to check out the customer.'],
  ['CAPY DIRT', 'playable', 'Drive the diggers, haul the dirt, and build it with your crew.'],
  ['CAPY FARM', 'playable', 'Plant, water and pick, then pile the harvest on your hat.'],
  ['CAPY DRAW', 'coming-soon', 'A place to draw and doodle with Capy.'],
  ['CAPY BEAT', 'coming-soon', 'Tap along to the beat with Capy.'],
  ['CAPY TYPE', 'coming-soon', 'Learn your way around the keyboard with Capy.'],
];

// Build once into a temp folder for the HTML checks.
const out = mkdtempSync(join(tmpdir(), 'capyclub-'));
await build(out, { quiet: true });
const html = readFileSync(join(out, 'index.html'), 'utf8');
process.on('exit', () => rmSync(out, { recursive: true, force: true }));

const sectionHtml = (id) => {
  const m = html.match(new RegExp(`<section[^>]*aria-labelledby="${id}"[\\s\\S]*?</section>`));
  assert.ok(m, `section ${id} exists`);
  return m[0];
};
const cards = (section) => section.match(/<li class="card[\s\S]*?<\/li>/g) ?? [];

test('registry lists the games in order with exact names and copy', () => {
  assert.deepEqual(
    games.map((g) => [g.title, g.status, g.description]),
    EXPECTED,
  );
});

test('registry is valid', () => {
  const { errors } = validateGames(games, srcDir);
  assert.deepEqual(errors, []);
});

test('the validator rejects placeholder, insecure, hash and repository links', () => {
  assert.equal(urlProblem(''), null);
  assert.equal(urlProblem('https://www.capykart.com/play/'), null);
  assert.equal(urlProblem('https://tinymana.github.io/Capyfish/play/'), null);
  assert.ok(urlProblem('#'));
  assert.ok(urlProblem('#play'));
  assert.ok(urlProblem('http://www.capykart.com/play/'));
  assert.ok(urlProblem('https://example.com/game'));
  assert.ok(urlProblem('https://github.com/tinymana/Capycafe'));
  assert.ok(urlProblem('capycafe.html'));
});

test('playable cards keep registry order and link straight to each game in the same tab', () => {
  const list = cards(sectionHtml('play-now'));
  const playable = games.filter((g) => g.status === 'playable');
  assert.equal(list.length, playable.length);
  playable.forEach((g, i) => {
    const card = list[i];
    assert.match(card, new RegExp(`<h3[^>]*>${g.title}</h3>`));
    const links = card.match(/<a [^>]*>[\s\S]*?<\/a>/g) ?? [];
    if (g.url) {
      assert.equal(links.length, 1, `${g.title} has one link`);
      assert.ok(links[0].includes(`href="${g.url}"`), `${g.title} links to ${g.url}`);
      assert.ok(!/target=/.test(links[0]), `${g.title} opens in the same tab`);
      assert.match(links[0], new RegExp(`>Play<span class="visually-hidden"> ${g.title}</span></a>`));
      assert.ok(!card.includes('Link unavailable'));
    } else {
      assert.equal(links.length, 0, `${g.title} has no link`);
      assert.ok(card.includes('<p class="unavailable">Link unavailable</p>'));
      assert.ok(!card.includes('Coming Soon'), 'a missing URL never looks like Coming Soon');
    }
  });
});

test('Coming Soon cards are visible and have nothing to click or focus', () => {
  const list = cards(sectionHtml('coming-soon'));
  assert.deepEqual(
    list.map((c) => c.match(/<h3[^>]*>([^<]+)<\/h3>/)[1]),
    ['CAPY DRAW', 'CAPY BEAT', 'CAPY TYPE'],
  );
  for (const card of list) {
    assert.ok(card.includes('<p class="badge">Coming Soon</p>'));
    assert.ok(!/<a[\s>]|<button|tabindex|href=|onclick/i.test(card));
  }
});

test('the show is on the page, plays from this site and has captions', () => {
  assert.deepEqual(validateEpisodes(episodes, srcDir).errors, []);
  const watch = sectionHtml('watch-show');
  assert.equal((watch.match(/<video /g) ?? []).length, episodes.length);
  for (const e of episodes) {
    assert.ok(watch.includes(`<source src="${e.video}" type="video/mp4">`));
    assert.ok(watch.includes(`<track kind="captions" src="${e.captions}"`));
    assert.ok(watch.includes(e.title));
  }
  assert.ok(!/<iframe|youtube|autoplay/i.test(html), 'no outside player, so no ads');
  assert.match(watch, /preload="none"/, 'the video only downloads when someone presses Watch');
  assert.ok(html.indexOf('id="play-now"') < html.indexOf('id="watch-show"') && html.indexOf('id="watch-show"') < html.indexOf('id="coming-soon"'));
});

test('no hash links and no root-relative asset paths', () => {
  assert.ok(!/href="#/.test(html));
  assert.ok(!/(src|href)="\//.test(html), 'paths stay relative so the site works in a subdirectory');
});

test('every local asset the page and stylesheet use exists in the build', () => {
  const css = readFileSync(join(out, 'styles.css'), 'utf8');
  const refs = new Set();
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) refs.add(m[1]);
  for (const m of html.matchAll(/srcset="([^"]+)"/g)) m[1].split(',').forEach((p) => refs.add(p.trim().split(/\s+/)[0]));
  for (const m of html.matchAll(/url\('([^']+)'\)/g)) refs.add(m[1]);
  for (const m of css.matchAll(/url\("([^"]+)"\)/g)) refs.add(m[1]);
  const local = [...refs].filter((r) => !/^(https?|data):/.test(r)).map((r) => r.split('?')[0]);
  assert.ok(local.length > 10);
  for (const r of local) assert.ok(existsSync(join(out, r)), `missing asset: ${r}`);
});

test('custom domain is set and the share image exists', () => {
  assert.equal(readFileSync(join(out, 'CNAME'), 'utf8').trim(), 'www.capyclub.games');
  const og = html.match(/<meta property="og:image" content="https:\/\/www\.capyclub\.games\/([^"]+)"/);
  assert.ok(og, 'og:image uses the www.capyclub.games address');
  assert.ok(existsSync(join(out, og[1])), `share image missing: ${og[1]}`);
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.capyclub\.games\/">/);
});

test('the grown-ups promises are on the page', () => {
  assert.match(html, /No ads, no loot boxes and nothing to buy with real money\./);
  assert.match(html, /No email needed and no typed chat\./);
});

test('docs/ (what GitHub Pages publishes) matches a fresh build', () => {
  const list = (dir, base = dir) =>
    readdirSync(dir).flatMap((f) => {
      const full = join(dir, f);
      return statSync(full).isDirectory() ? list(full, base) : [full.slice(base.length + 1)];
    }).sort();
  const docs = join(root, 'docs');
  assert.ok(existsSync(docs), 'docs/ is missing: run npm run build and commit docs/');
  assert.deepEqual(list(docs), list(out), 'docs/ has different files: run npm run build and commit docs/');
  for (const f of list(out)) {
    assert.ok(readFileSync(join(docs, f)).equals(readFileSync(join(out, f))), `docs/${f} is out of date: run npm run build and commit docs/`);
  }
});

test('the stylesheet link carries a version that changes with the CSS', () => {
  assert.match(html, /<link rel="stylesheet" href="styles\.css\?v=[0-9a-f]{10}">/);
});

test('Capy Hugs counter starts hidden and only calls the two hug functions', () => {
  assert.match(html, /<div class="hugs" data-hugs hidden>/);
  assert.match(html, /Capy Hugs/);
  const calls = [...html.matchAll(/rpc\/'|'(capyclub_[a-z_]+)'/g)].map((m) => m[1]).filter(Boolean);
  assert.deepEqual([...new Set(calls)].sort(), ['capyclub_hug', 'capyclub_hug_count']);
  assert.ok(!/service_role|sb_secret_/.test(html), 'no secret keys in the page');
});

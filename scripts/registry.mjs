// Validates the game registry (src/games.js) and renders the game cards as static HTML.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const STATUSES = ['playable', 'coming-soon'];
export const ICONS = ['kart', 'fish', 'cafe', 'draw', 'beat'];

// Hosts that are never a real game address.
const PLACEHOLDER_HOSTS = /(^|\.)(example\.(com|org|net)|localhost|placeholder\.[a-z]+|test|invalid)$/i;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Returns a reason string if `url` is not an acceptable game destination, otherwise null. */
export function urlProblem(url) {
  if (url === '') return null;
  if (typeof url !== 'string') return 'url must be a string';
  if (url.startsWith('#')) return 'hash links are not game destinations';
  let u;
  try {
    u = new URL(url);
  } catch {
    return 'url is not a full address';
  }
  if (u.protocol !== 'https:') return 'url must use https://';
  if (PLACEHOLDER_HOSTS.test(u.hostname)) return `${u.hostname} is a placeholder domain`;
  if (u.hostname === 'github.com' || u.hostname === 'www.github.com')
    return 'link to the published game, not its GitHub repository';
  return null;
}

/** Checks the registry. `srcDir` is used to confirm that art and scene files exist. */
export function validateGames(games, srcDir) {
  const errors = [];
  const warnings = [];
  const missingUrls = [];
  if (!Array.isArray(games) || games.length === 0) return { errors: ['games must be a non-empty array'], warnings, missingUrls };
  const ids = new Set();
  games.forEach((g, i) => {
    const where = `games[${i}]${g && g.id ? ` (${g.id})` : ''}`;
    if (!g || typeof g !== 'object') return errors.push(`${where}: must be an object`);
    if (!/^[a-z][a-z0-9-]*$/.test(g.id ?? '')) errors.push(`${where}: id must be a lowercase slug`);
    if (ids.has(g.id)) errors.push(`${where}: duplicate id`);
    ids.add(g.id);
    if (!g.title || typeof g.title !== 'string') errors.push(`${where}: title is required`);
    if (!g.description || typeof g.description !== 'string') errors.push(`${where}: description is required`);
    if (!STATUSES.includes(g.status)) errors.push(`${where}: status must be one of ${STATUSES.join(', ')}`);
    const url = g.url ?? '';
    const problem = urlProblem(url);
    if (problem) errors.push(`${where}: ${problem}`);
    if (g.status === 'playable' && url === '') missingUrls.push(g.title);
    if (g.status === 'coming-soon' && url) warnings.push(`${where}: has a url but is Coming Soon, so no link is shown`);
    for (const key of ['art', 'scene']) {
      const p = g[key] ?? '';
      if (p === '') continue;
      if (/^([a-z]+:|\/)/i.test(p)) errors.push(`${where}: ${key} must be a relative path inside src/`);
      else if (srcDir && !existsSync(join(srcDir, p))) errors.push(`${where}: ${key} file not found: src/${p}`);
    }
    if (g.icon && !ICONS.includes(g.icon)) errors.push(`${where}: icon must be one of ${ICONS.join(', ')}`);
    if (!g.art && !g.scene && !g.icon) errors.push(`${where}: needs art, a scene or an icon`);
  });
  return { errors, warnings, missingUrls };
}

/** Reads width and height from a WebP or PNG file header, or returns null. */
export function imageSize(file) {
  const b = readFileSync(file);
  if (b.toString('ascii', 1, 4) === 'PNG') return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  if (chunk === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  return null;
}

// Simple placeholder icons, shown when a game has no art. Replace by setting `art` in the registry.
const ICON_SVG = {
  kart: '<circle cx="34" cy="70" r="12"/><circle cx="86" cy="70" r="12"/><path d="M18 58 l10-22 h40 l14 14 h18 v8 z" fill="#ffc93c"/><path d="M60 36 v-18 l20 6 l-20 6"/>',
  fish: '<path d="M18 60 q34-34 70 0 q-36 34-70 0 z" fill="#19c3ff"/><path d="M86 60 l20-16 v32 z" fill="#19c3ff"/><circle cx="36" cy="54" r="5" fill="#3b1352"/>',
  cafe: '<path d="M38 40 h44 l-6 58 h-32 z" fill="#ff4fa3"/><path d="M34 40 h52 a26 14 0 0 0 -52 0 z" fill="#bfeeff"/><path d="M62 26 l10-20" stroke-width="7"/>',
  draw: '<path d="M24 92 l8-24 l50-50 l16 16 l-50 50 z" fill="#ffc93c"/><path d="M74 26 l16 16" /><path d="M24 92 l8-24 l16 16 z" fill="#ffd9b0"/><path d="M60 100 q14-14 28 0 t28 -6" fill="none" stroke="#ff4fa3"/>',
  beat: '<path d="M44 84 v-58 l50-10 v56" fill="none"/><ellipse cx="36" cy="86" rx="12" ry="9" fill="#7fe3ff"/><ellipse cx="86" cy="74" rx="12" ry="9" fill="#ff4fa3"/><path d="M44 40 l50-10" />',
};

function iconSvg(name) {
  return `<svg class="card__icon" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><circle cx="60" cy="60" r="56" fill="#fff"/><g fill="none" stroke="#3b1352" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${ICON_SVG[name] ?? ''}</g></svg>`;
}

function sceneHtml(g, srcDir) {
  const style = g.scene ? ` style="--scene: url('${esc(g.scene)}')"` : '';
  let art;
  if (g.art) {
    const size = srcDir ? imageSize(join(srcDir, g.art)) : null;
    const dims = size ? ` width="${size.width}" height="${size.height}"` : '';
    art = `<img class="card__art" src="${esc(g.art)}" alt=""${dims} loading="lazy" decoding="async">`;
  } else {
    art = g.icon ? iconSvg(g.icon) : '';
  }
  return `<div class="card__scene"${style}>${art}</div>`;
}

export function renderCard(g, srcDir) {
  const titleId = `game-${g.id}`;
  const soon = g.status === 'coming-soon';
  let action;
  if (soon) action = '';
  else if (g.url) action = `<a class="play-button" href="${esc(g.url)}">Play<span class="visually-hidden"> ${esc(g.title)}</span></a>`;
  else action = '<p class="unavailable">Link unavailable</p>';
  const badge = soon ? '<p class="badge">Coming Soon</p>' : '';
  return `<li class="card card--${esc(g.id)}${soon ? ' card--soon' : ''}">
          ${sceneHtml(g, srcDir)}
          <div class="card__body">
            <h3 class="card__title" id="${titleId}">${esc(g.title)}</h3>
            ${badge}
            <p class="card__copy">${esc(g.description)}</p>
            ${action}
          </div>
        </li>`;
}

const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

/** Checks the show registry (src/episodes.js). */
export function validateEpisodes(episodes, srcDir) {
  const errors = [];
  if (!Array.isArray(episodes)) return { errors: ['episodes must be an array'] };
  const numbers = new Set();
  episodes.forEach((e, i) => {
    const where = `episodes[${i}]`;
    if (!Number.isInteger(e?.number) || e.number < 1) errors.push(`${where}: number must be 1 or more`);
    if (numbers.has(e?.number)) errors.push(`${where}: duplicate episode number`);
    numbers.add(e?.number);
    for (const key of ['title', 'description', 'length']) if (!e?.[key]) errors.push(`${where}: ${key} is required`);
    for (const [key, ext] of [['video', '.mp4'], ['poster', '.webp'], ['captions', '.vtt']]) {
      const p = e?.[key] ?? '';
      if (!p.endsWith(ext) || /^([a-z]+:|\/)/i.test(p)) errors.push(`${where}: ${key} must be a relative ${ext} path inside src/`);
      else if (srcDir && !existsSync(join(srcDir, p))) errors.push(`${where}: ${key} file not found: src/${p}`);
      else if (srcDir && key === 'video' && statSync(join(srcDir, p)).size > MAX_VIDEO_BYTES) errors.push(`${where}: video is over 50 MB`);
    }
  });
  return { errors };
}

/** The show. Browser controls work without the page's script; the script swaps in the big Watch button. */
export function renderWatch(episodes) {
  if (!episodes.length) return '';
  const item = (e) => `<li class="episode" data-episode>
          <div class="episode__screen">
            <video class="episode__video" controls playsinline preload="none" width="1920" height="1080" poster="${esc(e.poster)}" aria-label="Episode ${e.number}: ${esc(e.title)}">
              <source src="${esc(e.video)}" type="video/mp4">
              <track kind="captions" src="${esc(e.captions)}" srclang="en" label="English">
            </video>
            <button class="watch-button" type="button" hidden>Watch<span class="visually-hidden"> episode ${e.number}, ${esc(e.title)}</span></button>
          </div>
          <div class="episode__body">
            <p class="episode__number">Episode ${e.number} <span class="episode__length">${esc(e.length)}</span></p>
            <h3 class="episode__title">${esc(e.title)}</h3>
            <p class="episode__copy">${esc(e.description)}</p>
          </div>
        </li>`;
  const newestFirst = [...episodes].sort((a, b) => b.number - a.number);
  return `<section class="watch" aria-labelledby="watch-show">
      <h2 class="section-title" id="watch-show">Watch the show</h2>
      <ul class="watch__list" role="list">
        ${newestFirst.map(item).join('\n        ')}
      </ul>
    </section>`;
}

export function renderSections(games, srcDir, episodes = []) {
  const playable = games.filter((g) => g.status === 'playable');
  const soon = games.filter((g) => g.status === 'coming-soon');
  const section = (id, heading, list, cls) =>
    list.length === 0
      ? ''
      : `<section class="games ${cls}" aria-labelledby="${id}">
      <h2 class="section-title" id="${id}">${heading}</h2>
      <ul class="games__list" role="list">
        ${list.map((g) => renderCard(g, srcDir)).join('\n        ')}
      </ul>
    </section>`;
  return section('play-now', 'Play now', playable, 'games--playable') + '\n    ' + renderWatch(episodes) + '\n    ' + section('coming-soon', 'Coming soon', soon, 'games--soon');
}

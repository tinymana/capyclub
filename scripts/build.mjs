// Builds the static site into docs/ (or the folder given as the first argument).
// GitHub Pages publishes docs/ from the main branch, so commit docs/ after building.
// Usage: node scripts/build.mjs [outDir]
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderSections, validateGames } from './registry.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src');

export async function build(outDir = join(root, 'docs'), { quiet = false } = {}) {
  // Cache-bust the import so tests and watch runs always read the current registry.
  const { games } = await import(`${pathToFileURL(join(srcDir, 'games.js'))}?t=${Date.now()}`);
  const { errors, warnings, missingUrls } = validateGames(games, srcDir);
  if (errors.length) throw new Error(`Game registry problems:\n  - ${errors.join('\n  - ')}`);

  const template = readFileSync(join(srcDir, 'index.html'), 'utf8');
  if (!template.includes('<!-- GAMES -->')) throw new Error('src/index.html is missing the <!-- GAMES --> marker');
  const html = template.replace('<!-- GAMES -->', renderSections(games, srcDir));

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'index.html'), html);
  cpSync(join(srcDir, 'styles.css'), join(outDir, 'styles.css'));
  cpSync(join(srcDir, 'assets'), join(outDir, 'assets'), { recursive: true });
  writeFileSync(join(outDir, '.nojekyll'), '');
  if (existsSync(join(srcDir, 'CNAME'))) cpSync(join(srcDir, 'CNAME'), join(outDir, 'CNAME')); // custom domain

  if (!quiet) {
    for (const w of warnings) console.warn(`warning: ${w}`);
    for (const t of missingUrls) console.warn(`warning: ${t} has no destination URL yet; its card shows "Link unavailable"`);
    console.log(`Built ${games.length} games into ${outDir}`);
  }
  return { outDir, warnings, missingUrls };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build(process.argv[2] ? resolve(process.argv[2]) : undefined).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}

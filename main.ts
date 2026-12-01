// Sunny Hollow Garden — the hand-in program (Node 22, standard library
// only). It copies game/ and screenshots/ from beside this file to
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, which is the
// summary the judge reads. Run it locally first:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: game/ and screenshots/ share /output's limits.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written to ' + out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written. Problems found:');
  for (const line of findProblems(out)) console.error('  ' + line);
  console.error('(buildDossier stopped at: ' + err.message + ')');
  process.exitCode = 1;
}

/** A short, plain list of what would keep this entry out: missing or
 *  oversized pieces, too many files, a bad screenshot name or type. */
function findProblems(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    found.push('game/index.html is missing');
  }
  let entries = 0;
  let bytes = 0;
  const walk = (path: string): void => {
    let items: any[] = [];
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(path + ' cannot be read');
      return;
    }
    for (const item of items) {
      entries += 1;
      const full = join(path, item.name);
      if (item.isDirectory()) walk(full);
      else if (item.isFile()) bytes += lstatSync(full).size;
      else found.push(full + ' is not a plain file');
    }
  };
  if (existsSync(gameDir)) walk(gameDir);
  if (entries > 993) found.push(`game/ has ${entries} entries (max 993)`);
  if (bytes > 50331648) found.push(`game/ is ${bytes} bytes (max 50331648)`);
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('screenshots/ is missing');
    return found;
  }
  const shots = readdirSync(shotsDir).filter((n: string) => !n.startsWith('.')).sort();
  if (shots.length === 0) found.push('screenshots/ holds no image');
  if (shots.length > 4) found.push(`screenshots/ has ${shots.length} files (max 4)`);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`screenshots/${name}: bad name`);
    }
    const full = join(shotsDir, name);
    if (lstatSync(full).size > 262144) found.push(`screenshots/${name} is over 256 KiB`);
    const head = readFileSync(full).subarray(0, 3);
    const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) found.push(`screenshots/${name} is neither PNG nor JPEG`);
  }
  return found;
}

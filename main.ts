// Hand-in program for VOIDBLOOM. It copies game/ and screenshots/ into the output directory
// (/output on the grader, $MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json with the vendored
// make.fun library. Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Limits the scorer enforces.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(describeRefusal(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal report: when buildDossier says no, list what is over which limit ----

function describeRefusal(dir: string, limits: DossierCaps, err: Error): string {
  const lines: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const maxPath = limits.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  let count = 0;
  let total = 0;
  const walk = (rel: string): void => {
    const abs = rel === '' ? join(dir, 'game') : join(dir, 'game', rel);
    let names: string[] = [];
    try {
      names = readdirSync(abs);
    } catch {
      lines.push(`game/${rel} cannot be read`);
      return;
    }
    for (const name of names) {
      const sub = rel === '' ? name : `${rel}/${name}`;
      const st = lstatSync(join(dir, 'game', sub));
      count++;
      if (Buffer.byteLength(sub) > maxPath) lines.push(`path too long (${fmt(Buffer.byteLength(sub))} bytes): game/${sub}`);
      if (st.isDirectory()) walk(sub);
      else if (st.isFile()) {
        total += st.size;
        if (sub === 'index.html' && st.size > INDEX_HTML_MAX_BYTES) lines.push(`game/index.html is ${fmt(st.size)} bytes, over ${fmt(INDEX_HTML_MAX_BYTES)}`);
      } else lines.push(`game/${sub} is a link or special file; only plain files are allowed`);
    }
  };
  if (!existsSync(join(dir, 'game', 'index.html'))) lines.push('game/index.html is missing');
  else walk('');
  if (count > (limits.game_max_files ?? Infinity)) lines.push(`game/ holds ${fmt(count)} entries, limit ${fmt(limits.game_max_files!)}`);
  if (total > (limits.game_max_bytes ?? Infinity)) lines.push(`game/ totals ${fmt(total)} bytes, limit ${fmt(limits.game_max_bytes!)}`);

  const shotDir = join(dir, 'screenshots');
  if (!existsSync(shotDir)) lines.push('screenshots/ is missing');
  else {
    const shots = readdirSync(shotDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) lines.push('screenshots/ has no images');
    if (shots.length > (limits.screenshots?.max ?? 4)) lines.push(`screenshots/ has ${shots.length} files: ${shots.join(', ')}`);
    for (const n of shots) {
      const size = lstatSync(join(shotDir, n)).size;
      if (size > (limits.screenshots?.max_bytes ?? Infinity)) lines.push(`screenshots/${n} is ${fmt(size)} bytes, over the cap`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(n)) lines.push(`screenshots/${n} has an invalid name`);
    }
  }
  if (lines.length === 0) return `main.ts: dossier.json not written: ${err.message}`;
  return [`main.ts: dossier.json not written (${lines.length} problem${lines.length === 1 ? '' : 's'}):`, ...lines.map((l) => `  ${l}`), `buildDossier said: ${err.message}`].join('\n');
}

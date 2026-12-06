// THE SILT LANTERN · 3 Scenes · 9 Hotspots · 4-Item Chain · 1 Tide Gate
//
// Hand-in program (Node 22, standard library only). The game is the static
// site under game/ — index.html plus its ES modules, playable offline in a
// desktop browser. This program copies game/ and screenshots/ beside it
// into the output directory and writes dossier.json with the vendored
// make.fun library, after asserting the staged screenshots are the four
// real 1280x800 renders the entry promises. Both grader runs write the
// same bytes: nothing here reads a clock, a random source, or the network.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GAME_TITLE = 'THE SILT LANTERN · 3 Scenes · 9 Hotspots · 4-Item Chain · 1 Tide Gate';
const EXPECTED_SHOTS = ['1-hero.png', '2-feedback.png', '3-dialogue.png', '4-climax.png'];
const SHOT_MAX_BYTES = 262144;

// The scorer's own caps, so a local run refuses exactly what the gate
// would refuse and the dossier bytes match the gate's rebuild.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: SHOT_MAX_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

/** Width and height from a PNG's IHDR chunk, or null when not a PNG. */
function pngSize(path: string): { width: number; height: number } | null {
  const head = readFileSync(path).subarray(0, 24);
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (head.length < 24 || signature.some((b, i) => head[i] !== b)) return null;
  return { width: head.readUInt32BE(16), height: head.readUInt32BE(20) };
}

/**
 * The staged-screenshot assertions: the entry promises four real renders
 * of its own code at 1280x800, named so the hero frame is the cover.
 * Any drift between screenshots/ and that promise fails the hand-in here,
 * where the maker can still fix it, instead of at the sealed gate.
 */
function assertScreenshots(dir: string): void {
  if (!existsSync(dir)) fail('screenshots/ is missing');
  const names = readdirSync(dir).filter((n) => !n.startsWith('.')).sort();
  if (names.join(',') !== EXPECTED_SHOTS.join(',')) {
    fail(`screenshots/ holds ${names.join(', ') || 'nothing'}; expected ${EXPECTED_SHOTS.join(', ')}`);
  }
  for (const name of names) {
    const path = join(dir, name);
    const bytes = statSync(path).size;
    if (bytes > SHOT_MAX_BYTES) fail(`screenshots/${name} is ${bytes} bytes (max ${SHOT_MAX_BYTES})`);
    const size = pngSize(path);
    if (!size) fail(`screenshots/${name} is not a PNG`);
    if (size.width !== 1280 || size.height !== 800) {
      fail(`screenshots/${name} is ${size.width}x${size.height}; the staged renders are 1280x800`);
    }
  }
}

/** The page must carry the exact judge title and load its own modules. */
function assertGame(dir: string): void {
  const indexPath = join(dir, 'index.html');
  if (!existsSync(indexPath)) fail('game/index.html is missing');
  const index = readFileSync(indexPath, 'utf8');
  if (!index.includes(`<title>${GAME_TITLE}</title>`)) fail('game/index.html does not carry the exact game title');
  for (const rel of ['style.css', 'src/main.js', 'src/engine.js', 'src/scenes.js', 'src/rain.js', 'src/shots.js']) {
    if (!existsSync(join(dir, rel))) fail(`game/${rel} is missing`);
  }
}

assertGame(join(here, 'game'));
assertScreenshots(join(here, 'screenshots'));

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`THE SILT LANTERN: dossier written (${Buffer.byteLength(dossier)} bytes), ${EXPECTED_SHOTS.length} screenshots staged.`);
} catch (err) {
  if (err instanceof DossierError) fail(`buildDossier refuses this entry: ${err.message}`);
  throw err;
}

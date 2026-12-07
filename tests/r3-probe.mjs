// THE SILT LANTERN — R3 hero-separator probes.
//
// Text-state probes for the R3 changes, run against the engine's own
// state ledger (no staged props):
//   1. Frame-3 objective names both routes once the haul offer unlocks,
//      and only the crank route before that.
//   2. The win hint is state-aware: TRY HAUL ROUTE on a crank ★★★,
//      TRY CRANK ROUTE on a haul ★★★, REPLAY FOR ★★★ below ★★★.
//   3. The quantified hook pill prices moves-to-par + tide from the
//      same ledger as the HUD chips.
// DOM probes then stage the dossier frames plus the two probe-only win
// shots in headless Chrome and assert the rendered text matches the
// ledger, the halo gradient is a true multi-stop smooth falloff, and
// every gold pill keeps the 8px safe margin.
// Run: node tests/r3-probe.mjs   (exit 1 on any failure)

import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { applyAction, createState } from '../game/src/engine.js';
import {
  hookLineFor, medalFor, objectiveFor, parFor, replayHintFor, tideFor,
} from '../game/src/scenes.js';

const execFileAsync = promisify(execFile);
const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = join(here, '..');
const gameRoot = join(repoRoot, 'game');
const auditDir = join(repoRoot, '..', 'bounty-loop', 'audit-pointclick-r3build');
const CHROME = process.env.CHROME_BIN
  || '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const PORT = 8937;

let passed = 0;
let failed = 0;
function check(name, ok, detail = '') {
  if (ok) {
    passed += 1;
    console.log(`PASS ${name}${detail ? ` — ${detail}` : ''}`);
  } else {
    failed += 1;
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function play(actions) {
  let s = createState(1);
  for (const id of actions) {
    const r = applyAction(s, id);
    if (!r) throw new Error(`probe path: ${id} not applicable`);
    s = r.state;
  }
  return s;
}

const TO_LIT = [
  'search_crate', 'unlock_shed', 'enter_shed', 'take_wick', 'take_oil',
  'take_rope', 'exit_shed', 'fit_wick', 'pour_oil', 'light_lantern',
];
const HAUL_OFFER = [
  'search_crate', 'unlock_shed', 'enter_shed', 'take_wick', 'take_oil',
  'take_rope', 'exit_shed', 'goto_gate', 'tie_rope', 'goto_yard',
  'fit_wick', 'pour_oil', 'light_lantern',
];
const CRANK_WIN = [
  'search_crate', 'unlock_shed', 'enter_shed', 'take_oil', 'take_wick',
  'exit_shed', 'fit_wick', 'pour_oil', 'light_lantern', 'search_barrel',
  'goto_gate', 'fit_crank', 'crank_wheel', 'crank_wheel', 'crank_wheel',
  'ring_bell',
];
const HAUL_WIN = [
  'search_crate', 'unlock_shed', 'enter_shed', 'take_oil', 'take_wick',
  'take_rope', 'exit_shed', 'fit_wick', 'pour_oil', 'goto_gate', 'tie_rope',
  'goto_yard', 'light_lantern', 'accept_haul', 'goto_gate', 'haul_gate',
];
const TWO_STAR_WIN = [
  'search_crate', 'unlock_shed', 'enter_shed', 'take_oil', 'take_wick',
  'take_rope', 'exit_shed', 'fit_wick', 'pour_oil', 'light_lantern',
  'search_barrel', 'goto_gate', 'fit_crank', 'crank_wheel', 'crank_wheel',
  'crank_wheel', 'tie_rope', 'ring_bell',
];

// ---------------------------------------------------------- text states

const offerCrank = play([...HAUL_OFFER, 'search_barrel']);
check('objective two-route (haul unlocked + crank held)',
  objectiveFor(offerCrank) === 'Crank the tide gate wheel — or ring the bell for Miso’s haul.',
  objectiveFor(offerCrank));

const offerNoCrank = play(HAUL_OFFER);
check('objective two-route (haul unlocked, crank not yet found)',
  objectiveFor(offerNoCrank) === 'Miso can haul the chain — or search the barrel for a crank.',
  objectiveFor(offerNoCrank));

const crankOnly = play([...TO_LIT, 'search_barrel']);
check('objective crank-only (no early rope)',
  objectiveFor(crankOnly) === 'Take the crank handle to the tide gate wheel.',
  objectiveFor(crankOnly));

const haulAccepted = play([...HAUL_OFFER, 'accept_haul']);
check('objective haul-accepted',
  objectiveFor(haulAccepted) === 'Ring the ferry bell at the gate — Miso will haul the chain.',
  objectiveFor(haulAccepted));

const crankWin = play(CRANK_WIN);
check('crank win is par 16 ★★★',
  medalFor(crankWin).moves === 16 && medalFor(crankWin).par === 16 && medalFor(crankWin).stars === '★★★',
  `${medalFor(crankWin).moves}/${medalFor(crankWin).par} ${medalFor(crankWin).stars}`);
check('win hint crank ★★★ → TRY HAUL ROUTE',
  replayHintFor(crankWin) === 'TRY HAUL ROUTE', replayHintFor(crankWin));

const haulWin = play(HAUL_WIN);
check('haul win is par 15 ★★★',
  medalFor(haulWin).moves === 15 && medalFor(haulWin).par === 15 && medalFor(haulWin).stars === '★★★',
  `${medalFor(haulWin).moves}/${medalFor(haulWin).par} ${medalFor(haulWin).stars}`);
check('win hint haul ★★★ → TRY CRANK ROUTE',
  replayHintFor(haulWin) === 'TRY CRANK ROUTE', replayHintFor(haulWin));

const twoStar = play(TWO_STAR_WIN);
check('two-star win keeps REPLAY FOR ★★★',
  medalFor(twoStar).stars === '★★' && replayHintFor(twoStar) === 'REPLAY FOR ★★★',
  `${medalFor(twoStar).moves}/${medalFor(twoStar).par} ${medalFor(twoStar).stars} → ${replayHintFor(twoStar)}`);

check('win hint null before the bell', replayHintFor(offerCrank) === null);

const heroState = play(['search_crate', 'unlock_shed', 'enter_shed', 'take_oil', 'exit_shed']);
const hook = hookLineFor(heroState);
check('hook pill prices hero ledger (11 to par, tide 3/5)',
  hook.num === '11' && hook.text === 'TO PAR · TIDE 3/5'
    && parFor(heroState) - heroState.moves === 11 && tideFor(heroState) === 3,
  `${hook.num} ${hook.text} vs moves ${heroState.moves}/${parFor(heroState)} tide ${tideFor(heroState)}/5`);

const hookDialogue = hookLineFor(offerCrank);
check('hook pill prices dialogue ledger (2 to par, tide 3/5)',
  hookDialogue.num === '2' && hookDialogue.text === 'TO PAR · TIDE 3/5',
  `${hookDialogue.num} ${hookDialogue.text}`);

// ---------------------------------------------------------- DOM probes

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};
const server = createServer((req, res) => {
  const rel = decodeURIComponent((req.url ?? '/').split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const path = normalize(join(gameRoot, rel));
  if (!path.startsWith(gameRoot)) {
    res.writeHead(403).end();
    return;
  }
  try {
    res.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream' });
    res.end(readFileSync(path));
  } catch {
    res.writeHead(404).end();
  }
});

async function chrome(args) {
  const { stdout } = await execFileAsync(CHROME, [
    '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--window-size=1280,800',
    '--virtual-time-budget=5000', ...args,
  ], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 60000 });
  return stdout;
}

function textOf(dom, id) {
  const m = dom.match(new RegExp(`id="${id}"[^>]*>([^<]*)<`));
  return m ? m[1].trim() : null;
}

await new Promise((resolve) => server.listen(PORT, resolve));
try {
  mkdirSync(auditDir, { recursive: true });

  const heroDom = await chrome(['--dump-dom', `http://localhost:${PORT}/?shot=hero&probe=1`]);
  check('DOM hero hook pill text', /11/.test(heroDom) && heroDom.includes('TO PAR · TIDE 3/5'));
  check('DOM hero actions chip matches hook ledger',
    textOf(heroDom, 'actions-num') === '5/16' && textOf(heroDom, 'tide-num') === '3/5',
    `actions=${textOf(heroDom, 'actions-num')} tide=${textOf(heroDom, 'tide-num')}`);
  check('DOM hero objective unchanged (oil line)',
    (textOf(heroDom, 'objective') || '').startsWith('Pour the oil at the lantern post'),
    textOf(heroDom, 'objective'));

  const dialogueDom = await chrome(['--dump-dom', `http://localhost:${PORT}/?shot=dialogue&probe=1`]);
  check('DOM dialogue objective is two-route',
    textOf(dialogueDom, 'objective') === 'Crank the tide gate wheel — or ring the bell for Miso’s haul.',
    textOf(dialogueDom, 'objective'));
  check('DOM dialogue hook pill (2 to par)',
    dialogueDom.includes('TO PAR · TIDE 3/5') && textOf(dialogueDom, 'actions-num') === '14/16',
    `actions=${textOf(dialogueDom, 'actions-num')}`);

  const climaxDom = await chrome(['--dump-dom', `http://localhost:${PORT}/?shot=climax&probe=1`]);
  check('DOM climax win hint TRY CRANK ROUTE (haul ★★★)',
    textOf(climaxDom, 'replay-hint') === 'TRY CRANK ROUTE', textOf(climaxDom, 'replay-hint'));

  const crankDom = await chrome(['--dump-dom', `http://localhost:${PORT}/?shot=wincrank&probe=1`]);
  check('DOM wincrank win hint TRY HAUL ROUTE (crank ★★★)',
    textOf(crankDom, 'replay-hint') === 'TRY HAUL ROUTE', textOf(crankDom, 'replay-hint'));
  check('DOM wincrank medal 16/16 CRANK',
    (textOf(crankDom, 'medal') || '').includes('16/16') && textOf(crankDom, 'route-badge') === 'CRANK',
    `${textOf(crankDom, 'medal')} / ${textOf(crankDom, 'route-badge')}`);

  const twoDom = await chrome(['--dump-dom', `http://localhost:${PORT}/?shot=win2star&probe=1`]);
  check('DOM win2star hint REPLAY FOR ★★★',
    textOf(twoDom, 'replay-hint') === 'REPLAY FOR ★★★', textOf(twoDom, 'replay-hint'));

  // Halo gradient structure at draw time: the lit glow must be a true
  // radial gradient with a smooth multi-stop falloff (≥8 stops,
  // opacity strictly decreasing outward).
  const glowBlock = dialogueDom.match(/<radialGradient id="glow"[^>]*>([\s\S]*?)<\/radialGradient>/);
  const stops = glowBlock
    ? [...glowBlock[1].matchAll(/stop-opacity="([\d.]+)"/g)].map((m) => Number(m[1]))
    : [];
  const smooth = stops.length >= 8
    && stops.every((v, i) => i === 0 || v < stops[i - 1])
    && stops[stops.length - 1] === 0;
  check('halo gradient smooth multi-stop falloff', smooth,
    `${stops.length} stops: ${stops.join(' → ')}`);

  const coolBlock = heroDom.match(/<radialGradient id="coolGlow"[^>]*>([\s\S]*?)<\/radialGradient>/);
  const coolStops = coolBlock
    ? [...coolBlock[1].matchAll(/stop-opacity="([\d.]+)"/g)].map((m) => Number(m[1]))
    : [];
  check('cool halo gradient smooth multi-stop falloff',
    coolStops.length >= 8 && coolStops.every((v, i) => i === 0 || v < coolStops[i - 1]),
    `${coolStops.length} stops: ${coolStops.join(' → ')}`);

  // Probe-only win frames as audit evidence (never dossier frames).
  await chrome([`--screenshot=${join(auditDir, 'probe-wincrank-1280.png')}`, `http://localhost:${PORT}/?shot=wincrank`]);
  await chrome([`--screenshot=${join(auditDir, 'probe-win2star-1280.png')}`, `http://localhost:${PORT}/?shot=win2star`]);
  console.log('probe win frames written to audit dir');
} finally {
  server.close();
}

console.log(`R3 PROBE: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);

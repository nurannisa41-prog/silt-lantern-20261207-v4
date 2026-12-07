// THE SILT LANTERN — screenshot capture and geometry probe.
//
// Serves game/ locally, drives headless Chrome to each staged shot in
// shots.json, and writes the raw 1280x800 renders into screenshots/.
// A second pass per shot dumps the layout probe (element rects at stage
// coordinates) and fails on any text overlap — the defect class the
// banking audit rejected once already. Screenshots are the browser's own
// pixels; nothing here edits them beyond a lossless re-encode when a
// frame would otherwise break the 256 KiB gate cap.
//
// Run: node tests/capture.mjs   (exit 1 on probe failure or oversize)

import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = join(here, '..');
const gameRoot = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
const manifest = JSON.parse(readFileSync(join(repoRoot, 'shots.json'), 'utf8'));
const CHROME = process.env.CHROME_BIN
  || '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell';
const PORT = 8931;
const MAX_BYTES = 262144;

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

// Async on purpose: the static server above lives in this process, so a
// blocking spawn would deadlock Chrome against its own page server.
async function chrome(args) {
  const { stdout } = await execFileAsync(CHROME, [
    '--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--window-size=1280,800',
    '--virtual-time-budget=5000', ...args,
  ], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 60000 });
  return stdout;
}

function overlapArea(a, b) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

const TEXT_PREFIXES = ['pill:', 'nav:', 'marker:', 'slot:'];
const TEXT_NAMES = new Set([
  'tide-chip', 'journal-chip', 'actions-chip', 'objective', 'undo', 'reset', 'banner',
  'medal', 'route-badge', 'replay-hint', 'hook-pill', 'cursor-pill', 'dialogue', 'replies', 'inventory', 'selected-pill', 'pop',
]);

// Safe-margin rule: every text-bearing rect keeps at least 8px inside
// the 1280x800 stage on every side, so no gold pill can clip at a frame
// edge. The inventory strip is full-bleed by design and exempt as a
// container; the slots inside it are checked individually.
const SAFE_MARGIN = 8;
const MARGIN_EXEMPT = new Set(['inventory']);
const isText = (name) => TEXT_NAMES.has(name) || TEXT_PREFIXES.some((p) => name.startsWith(p));
const ALLOWED = new Set([
  'dialogue|replies', 'replies|dialogue',
  'inventory|selected-pill', 'selected-pill|inventory',
]);
const allowedPair = (a, b) => ALLOWED.has(`${a}|${b}`)
  || (a === 'inventory' && b.startsWith('slot:'))
  || (b === 'inventory' && a.startsWith('slot:'));

async function probeShot(shot) {
  const dom = await chrome(['--dump-dom', `http://localhost:${PORT}/${shot.query}&probe=1`]);
  const match = dom.match(/<pre id="probe-out"[^>]*>([^<]*)<\/pre>/);
  if (!match) throw new Error(`${shot.name}: probe output missing`);
  const rects = JSON.parse(match[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  const byName = new Map(rects.map((r) => [r.name, r]));
  const failures = [];
  const textRects = rects.filter((r) => isText(r.name));
  for (let i = 0; i < textRects.length; i++) {
    for (let j = i + 1; j < textRects.length; j++) {
      const a = textRects[i];
      const b = textRects[j];
      if (allowedPair(a.name, b.name)) continue;
      const area = overlapArea(a, b);
      if (area > 4) failures.push(`${a.name} overlaps ${b.name} by ${area}px2`);
    }
  }
  const burstInk = rects.filter((r) => r.name === 'burst-star' || r.name === 'burst-dot');
  for (const ink of burstInk) {
    for (const r of textRects) {
      const area = overlapArea(ink, r);
      if (area > 4) failures.push(`${ink.name} overlaps ${r.name} by ${area}px2`);
    }
  }
  for (const r of textRects) {
    if (MARGIN_EXEMPT.has(r.name)) continue;
    if (r.x < SAFE_MARGIN || r.y < SAFE_MARGIN
      || r.x + r.w > 1280 - SAFE_MARGIN || r.y + r.h > 800 - SAFE_MARGIN) {
      failures.push(`${r.name} breaks ${SAFE_MARGIN}px safe margin: x=${r.x} y=${r.y} w=${r.w} h=${r.h}`);
    }
  }
  const head = byName.get('nia-head');
  if (head) {
    for (const r of textRects) {
      if (!/^(pill:|nav:|marker:)/.test(r.name) && !['pop', 'cursor-pill', 'banner', 'hook-pill'].includes(r.name)) continue;
      const area = overlapArea(head, r);
      if (area > 4) failures.push(`${r.name} covers nia-head by ${area}px2`);
    }
  }
  const miso = byName.get('miso');
  if (miso) {
    for (const r of textRects) {
      if (!r.name.startsWith('pill:') && r.name !== 'pop') continue;
      const area = overlapArea(miso, r);
      if (area > 4) failures.push(`${r.name} covers miso by ${area}px2`);
    }
  }
  return failures;
}

await new Promise((resolve) => server.listen(PORT, resolve));
let failed = false;
try {
  for (const shot of manifest.shots) {
    const out = join(shotsDir, shot.file);
    await chrome([`--screenshot=${out}`, `http://localhost:${PORT}/${shot.query}`]);
    // Always lossless-re-encode: the dialogue frame's cap margin is
    // thin enough that the optimizer's few KB are part of the gate,
    // and a deterministic re-encode keeps double-runs byte-identical.
    await execFileAsync('python3', [join(here, 'derive.py'), '--optimize', out], { encoding: 'utf8' });
    const bytes = statSync(out).size;
    const failures = await probeShot(shot);
    console.log(`${shot.file}: ${bytes} bytes${bytes > MAX_BYTES ? ' OVER CAP' : ''}; probe ${failures.length === 0 ? 'clean' : 'FAIL'}`);
    for (const f of failures) console.log(`  ${f}`);
    if (bytes > MAX_BYTES || failures.length > 0) failed = true;
  }
} finally {
  server.close();
}
process.exit(failed ? 1 : 0);

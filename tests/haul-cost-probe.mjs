// THE SILT LANTERN — haul-cost explicitness probe.
//
// Trio standard: a faster route must forgo something the slower route
// keeps, proven in the solver graph, not claimed in prose. This probe
// enumerates every reachable win state and asserts the finale-flame
// branch prices the haul route's one-move par saving:
//   1. STEADY FLAME is reachable only on crank wins;
//   2. LOW FLAME is reachable only on haul wins;
//   3. the par-15 haul win pays LOW FLAME while the par-16 crank win
//      keeps STEADY FLAME (the 1-move saving costs the steady finale);
//   4. both routes still win with no dead ends introduced (the flame
//      is derived from routeHaul, so the graph itself is unchanged).
// Output is a fixed JSON ledger; run twice and diff for the
// determinism gate (byte-identical).
// Run: node tests/haul-cost-probe.mjs   (exit 1 on any failure)

import { ACTIONS, medalFor } from '../game/src/scenes.js';
import { applyAction, canApply, createState, isWin, stateKey } from '../game/src/engine.js';

const FREE_ACTIONS = new Set(['talk_miso', 'accept_haul']);

// Breadth-first over the engine graph, tracking minimum par-moves to
// each state (talk and the haul accept are free, as the HUD counts).
function exploreWithMoves() {
  const start = createState(1);
  const best = new Map([[stateKey(start), { state: start, moves: 0 }]]);
  const queue = [start];
  while (queue.length > 0) {
    const state = queue.shift();
    const fromMoves = best.get(stateKey(state)).moves;
    for (const action of ACTIONS) {
      if (!canApply(state, action)) continue;
      const result = applyAction(state, action.id);
      if (!result) continue;
      const moves = fromMoves + (FREE_ACTIONS.has(action.id) ? 0 : 1);
      const key = stateKey(result.state);
      if (!best.has(key) || moves < best.get(key).moves) {
        best.set(key, { state: result.state, moves });
        queue.push(result.state);
      }
    }
  }
  return best;
}

const best = exploreWithMoves();
const wins = [...best.values()].filter(({ state }) => isWin(state));

const byRouteFlame = {};
for (const { state } of wins) {
  const medal = medalFor(state);
  const key = `${medal.route}|${medal.flame}`;
  byRouteFlame[key] = (byRouteFlame[key] || 0) + 1;
}

const minMoves = (route, flame) => {
  let min = null;
  for (const { state, moves } of wins) {
    const medal = medalFor(state);
    if (medal.route !== route || medal.flame !== flame) continue;
    if (min === null || moves < min) min = moves;
  }
  return min;
};

const checks = [];
const check = (name, ok, detail) => checks.push({ name, ok, detail });

const steadyOnHaul = wins.some(({ state }) => {
  const m = medalFor(state);
  return m.route === 'MISO HAUL' && m.flame === 'STEADY FLAME';
});
check('STEADY FLAME unreachable via haul', !steadyOnHaul,
  `haul wins with STEADY FLAME: ${byRouteFlame['MISO HAUL|STEADY FLAME'] || 0}`);

const lowOnCrank = wins.some(({ state }) => {
  const m = medalFor(state);
  return m.route === 'CRANK' && m.flame === 'LOW FLAME';
});
check('LOW FLAME unreachable via crank', !lowOnCrank,
  `crank wins with LOW FLAME: ${byRouteFlame['CRANK|LOW FLAME'] || 0}`);

const haulPar = minMoves('MISO HAUL', 'LOW FLAME');
check('haul par 15 pays LOW FLAME', haulPar === 15,
  `min haul-win moves: ${haulPar} (flame LOW FLAME)`);

const crankPar = minMoves('CRANK', 'STEADY FLAME');
check('crank par 16 keeps STEADY FLAME', crankPar === 16,
  `min crank-win moves: ${crankPar} (flame STEADY FLAME)`);

check('both routes reach a win', wins.length > 0
  && (byRouteFlame['MISO HAUL|LOW FLAME'] || 0) > 0
  && (byRouteFlame['CRANK|STEADY FLAME'] || 0) > 0,
  `win states by route|flame: ${JSON.stringify(byRouteFlame)}`);

const failed = checks.filter((c) => !c.ok);
const ledger = {
  reachableStates: best.size,
  winStates: wins.length,
  byRouteFlame,
  haulParMoves: haulPar,
  crankParMoves: crankPar,
  cost: 'haul saves 1 move (15 vs 16) and forgoes STEADY FLAME; crank keeps STEADY FLAME',
  checks: checks.map((c) => ({ name: c.name, ok: c.ok, detail: c.detail })),
  verdict: failed.length === 0 ? 'PASS' : 'FAIL',
};
console.log(JSON.stringify(ledger, null, 2));
process.exit(failed.length === 0 ? 0 : 1);

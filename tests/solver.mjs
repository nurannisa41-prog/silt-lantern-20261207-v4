// THE SILT LANTERN — solver verification.
//
// Walks the engine's own action table as a state graph and proves the
// three properties the dossier claims:
//   1. the win is reachable, by the intended chain;
//   2. no reachable state is a dead end (every state can still win);
//   3. no key sits behind its own door (every action's preconditions are
//      satisfiable in the graph with that action removed).
// Run: node tests/solver.mjs   (exit 1 on any failure)

import { ACTIONS } from '../game/src/scenes.js';
import { applyAction, canApply, createState, isWin, stateKey } from '../game/src/engine.js';

function explore(excludeActionId = null) {
  const start = createState(1);
  const seen = new Map([[stateKey(start), { state: start, parent: null, via: null }]]);
  const edges = new Map(); // key -> [key]
  const queue = [start];
  while (queue.length > 0) {
    const state = queue.shift();
    const fromKey = stateKey(state);
    const targets = [];
    for (const action of ACTIONS) {
      if (action.id === excludeActionId) continue;
      if (!canApply(state, action)) continue;
      const result = applyAction(state, action.id);
      if (!result) continue;
      const toKey = stateKey(result.state);
      targets.push(toKey);
      if (!seen.has(toKey)) {
        seen.set(toKey, { state: result.state, parent: fromKey, via: action.id });
        queue.push(result.state);
      }
    }
    edges.set(fromKey, targets);
  }
  return { seen, edges };
}

function shortestWinPath(seen) {
  let best = null;
  for (const [key, node] of seen) {
    if (!isWin(node.state)) continue;
    const path = [];
    let cursor = key;
    while (seen.get(cursor).via) {
      path.unshift(seen.get(cursor).via);
      cursor = seen.get(cursor).parent;
    }
    if (!best || path.length < best.length) best = path;
  }
  return best;
}

function statesThatCanWin(seen, edges) {
  const reverse = new Map();
  for (const [from, targets] of edges) {
    for (const to of targets) {
      if (!reverse.has(to)) reverse.set(to, []);
      reverse.get(to).push(from);
    }
  }
  const canWin = new Set();
  const queue = [];
  for (const [key, node] of seen) {
    if (isWin(node.state)) {
      canWin.add(key);
      queue.push(key);
    }
  }
  while (queue.length > 0) {
    const key = queue.shift();
    for (const prev of reverse.get(key) || []) {
      if (!canWin.has(prev)) {
        canWin.add(prev);
        queue.push(prev);
      }
    }
  }
  return canWin;
}

const { seen, edges } = explore();
const lines = [];
let failed = false;

lines.push(`reachable states: ${seen.size}`);

const path = shortestWinPath(seen);
if (path) {
  lines.push(`CHECK 1 PASS: win reachable. Shortest action path (${path.length} actions):`);
  lines.push(`  ${path.join(' -> ')}`);
} else {
  lines.push('CHECK 1 FAIL: win is not reachable.');
  failed = true;
}

const canWin = statesThatCanWin(seen, edges);
if (canWin.size === seen.size) {
  lines.push(`CHECK 2 PASS: every one of ${seen.size} reachable states can still reach the win (no soft-locks).`);
} else {
  lines.push(`CHECK 2 FAIL: ${seen.size - canWin.size} reachable states cannot reach the win.`);
  failed = true;
}

let doorFailures = 0;
for (const action of ACTIONS) {
  const without = explore(action.id);
  const satisfiable = [...without.seen.values()].some((node) => canApply(node.state, action));
  if (!satisfiable) {
    lines.push(`CHECK 3 FAIL: ${action.id} preconditions are unsatisfiable without ${action.id}.`);
    doorFailures += 1;
  }
}
if (doorFailures === 0) {
  lines.push('CHECK 3 PASS: every action\'s preconditions are satisfiable without that action (no key behind its own door).');
} else {
  failed = true;
}

lines.push(failed ? 'SOLVER: FAILURES PRESENT.' : 'SOLVER: all checks passed.');
console.log(lines.join('\n'));
process.exit(failed ? 1 : 0);

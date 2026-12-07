# THE SILT LANTERN · 3 Scenes · 9 Hotspots · 4-Item Chain · 1 Tide Gate

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/nurannisa41-prog/silt-lantern-20261207-v4/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/nurannisa41-prog/silt-lantern-20261207-v4/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

Built for [make.fun](https://make.fun/c/best-point-and-click-game-20261206-2000).

A 15-minute tidal point-and-click: relight the lock-house lantern and crank
the tide gate open before the last ferry grounds.

You are Nia, the lock-keeper's apprentice, in a canal lock-house yard at
dusk in the rain. The tide turns in twenty minutes. The lantern is dark,
the shed is locked, and the ferry is coming down the cut. Search the
crate, unlock the shed, fit the wick and pour the oil, light the lantern,
follow Miso the harbour cat's hint to the crank handle, and crank the
tide gate open — three full turns — then ring the ferry bell.

## Run it

Open `game/index.html` in a desktop browser to play. To rebuild the
hand-in dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- Click a labelled hotspot to walk to it and interact. Click again for
  the deeper look line.
- Click an inventory item, then a hotspot, to use the item there. The
  cursor pill names what you are about to do.
- Talk to Miso: her hints escalate, and she remembers whether the
  lantern is lit.
- The journal (top right) always names your current objective. UNDO
  restores the exact previous state; RESET starts over.

## The chain

Crate → brass key → shed → oil flask + lamp wick → fit and light the
lantern → rain barrel (Miso's hint, or the lantern's glint) → crank
handle → gate wheel (read the gauge: three turns) → ferry bell. The
rope coil and mooring post are an optional completionist beat that
completes the journal; they never gate the win.

## Structure

- `main.ts` — Node 22 entry; copies `game/` and `screenshots/` to the
  output and writes the dossier.
- `game/index.html` — the game page (no network, no build step).
- `game/style.css` — palette roles and the HUD system.
- `game/src/scenes.js` — the three painted SVG scenes and the hotspot
  data table (preconditions and effects in one place).
- `game/src/engine.js` — state, inventory, dialogue, undo snapshots.
- `game/src/rain.js` — the seeded rain layer.
- `game/src/shots.js` — staged screenshot states for the dossier.
- `tests/` — solver reachability log and determinism double-run log.

The hotspot actions are authored once as data and read by both the game
and the solver test, which proves the win reachable, proves no reachable
state is a dead end, and proves every key is obtainable before its door.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>

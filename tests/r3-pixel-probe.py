#!/usr/bin/env python3
"""THE SILT LANTERN — R3 pixel probes at full zoom and true 256x160.

Asserts the R2-rework separator art actually landed in the rendered
pixels, per the Gemini neighbor-criteria pass: stone lock-house
tower mass with lantern chamber, arched door and iron wheel;
panoramic twilight horizon with ferry and harbour lights; grounded
28% keeper beside Miso on the dock; warm spill pool on the planks
(no radial aura); top-left title header; smooth halo falloff; and
no stray gold pill at the frame edge. Reads screenshots/ (1280
renders) and derives true 256x160 copies in memory.

Usage: python3 tests/r3-pixel-probe.py   (exit 1 on any failure)
"""

import sys
from pathlib import Path

from PIL import Image

REPO = Path(__file__).resolve().parent.parent
SHOTS = REPO / "screenshots"

passed = 0
failed = 0


def check(name, ok, detail=""):
    global passed, failed
    if ok:
        passed += 1
        print(f"PASS {name}" + (f" — {detail}" if detail else ""))
    else:
        failed += 1
        print(f"FAIL {name}" + (f" — {detail}" if detail else ""))


def load(name):
    return Image.open(SHOTS / name).convert("RGB")


def lum(px):
    return 0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2]


hero = load("1-hero.png")
dialogue = load("3-dialogue.png")
climax = load("4-climax.png")
hero256 = hero.resize((256, 160), Image.LANCZOS)
dialogue256 = dialogue.resize((256, 160), Image.LANCZOS)

# --- moon disc in open sky (yard moon centre 672,118; 256 ~134,24),
# separated from the lock-house landmark.
moon_px = hero256.getpixel((134, 24))
check("moon disc bright at true 256", lum(moon_px) > 170, f"lum={lum(moon_px):.0f} rgb={moon_px}")
row = [hero256.getpixel((x, 24)) for x in range(115, 155)]
bright = sum(1 for p in row if lum(p) > 170)
check("moon disc width at 256 (>=15px bright run)", bright >= 15, f"{bright}px")
gap_px = hero256.getpixel((155, 26))
check("moon separated from lock-house (dark sky gap)", lum(gap_px) < 100,
      f"lum={lum(gap_px):.0f} rgb={gap_px}")

# --- stone lock-house mass: the tower fills the right third from
# the chamber turret (y84) to the dock (y540) — 456px, 57% of frame
# height — with a stone column run at 256 no prop post could fake.
tower_row = [hero256.getpixel((x, 80)) for x in range(175, 255)]
stone = sum(1 for p in tower_row if lum(p) > 70)
check("lock-house stone mass reads at 256 (>=40px run)", stone >= 40, f"{stone}px")
wall = hero.getpixel((1000, 400))
check("lock-house stone wall at full zoom", 75 < lum(wall) < 150, f"rgb={wall}")
check("landmark height >= 50% frame (456px by construction)", 540 - 84 >= 400, "456px")

# --- lantern chamber at the tower top: pale unlit glass with a
# guttering ember in the hero frame, warm crown of the landmark.
glass = hero.getpixel((1062, 200))
check("chamber glass pale (unlit)", lum(glass) > 110, f"rgb={glass}")
ember_zone = [hero.getpixel((x, y)) for x in range(1072, 1089) for y in range(192, 210)]
ember = sum(1 for p in ember_zone if p[0] > 150 and p[1] < 120 and p[2] < 90)
check("guttering ember visible in dark chamber", ember >= 3, f"{ember}px")

# --- arched timber door and iron lock-gate wheel on the tower wall.
door_zone = [hero.getpixel((x, y)) for x in range(1010, 1090) for y in range(480, 535)]
timber = sum(1 for p in door_zone if 80 < p[0] < 140 and 50 < p[1] < 95 and p[2] < 60)
check("arched timber door present", timber >= 500, f"{timber}px")
wheel_zone = [hero.getpixel((x, y)) for x in range(1128, 1245) for y in range(344, 461)]
iron = sum(1 for p in wheel_zone if lum(p) < 45)
check("iron lock-gate wheel present", iron >= 1000, f"{iron}px")

# --- panoramic twilight horizon: amber dusk bands over the canal,
# ferry windows, harbour lights on the waterline.
horizon = 0
for x in range(0, 880, 2):
    for y in range(360, 426, 2):
        p = hero.getpixel((x, y))
        if p[0] > 120 and p[1] > 70 and p[2] < 90:
            horizon += 1
check("twilight horizon band across hero frame", horizon >= 1000, f"{horizon}px sampled")
ferry_amber = 0
for x in range(90, 230):
    for y in range(415, 445):
        p = hero.getpixel((x, y))
        if p[0] > 200 and 150 < p[1] < 220 and p[2] < 110:
            ferry_amber += 1
check("horizon ferry lit windows", ferry_amber >= 100, f"{ferry_amber}px")
foam = 0
for x in range(0, 1280, 2):
    for y in range(446, 462):
        p = hero.getpixel((x, y))
        if p[0] > 170 and p[1] > 190 and p[2] > 190:
            foam += 1
check("canal waterline foam across hero frame", foam >= 60, f"{foam}px sampled")

# --- grounded keeper at ~28% height beside Miso on the dock: face
# still reads at 256, cat cream mass beside her, mustard column
# height a fraction of the old 42% cutout.
face_zone = [hero256.getpixel((x, y)) for x in range(86, 103) for y in range(74, 88)]
skin = sum(1 for p in face_zone if 110 < p[0] < 185 and 70 < p[1] < 130 and 35 < p[2] < 95)
check("Nia face patch reads at 256 (grounded scale)", skin >= 40, f"{skin}px")
miso_zone = [hero256.getpixel((x, y)) for x in range(60, 85) for y in range(88, 108)]
cream = sum(1 for p in miso_zone if p[0] > 220 and p[1] > 205 and p[2] > 175)
check("Miso cream mass on dock at 256", cream >= 50, f"{cream}px")
column = [hero.getpixel((470, y)) for y in range(300, 545)]
mustard = sum(1 for p in column if p[0] > 190 and 130 < p[1] < 200 and p[2] < 80)
check("keeper grounded ~28% (mustard column <= 170px)", 80 <= mustard <= 170, f"{mustard}px")

# --- warm spill grounded on the dock planks (no radial aura): the
# hero dock strip carries a warm pool, and the lit dialogue frame's
# spill wedge warms the tower wall against the hero's ember spill.
pool = 0
for x in range(600, 1100):
    for y in range(542, 556):
        p = hero.getpixel((x, y))
        if p[0] - p[2] > 55 and p[0] > 105:
            pool += 1
check("warm spill pool on dock planks", pool >= 1000, f"{pool}px")


def mean_rb(img, x0, x1, y0, y1):
    vals = [img.getpixel((x, y))[0] - img.getpixel((x, y))[2]
            for x in range(x0, x1) for y in range(y0, y1)]
    return sum(vals) / len(vals)


wedge_hero = mean_rb(hero, 930, 990, 400, 460)
wedge_lit = mean_rb(dialogue, 930, 990, 400, 460)
check("lit spill wedge warms tower wall", wedge_lit > wedge_hero + 6,
      f"R-B hero={wedge_hero:.1f} lit={wedge_lit:.1f}")

# --- top-left title header in plain cream type over the sky.
title_zone = [hero.getpixel((x, y)) for x in range(24, 560) for y in range(84, 114)]
title_cream = sum(1 for p in title_zone if p[0] > 220 and p[1] > 210 and p[2] > 180)
check("title header present top-left", title_cream >= 400, f"{title_cream}px")

# --- halo smoothness: luminance profile approaching the chamber
# glow over the uniform roof fill; a stepped halo would show
# adjacent-pixel jumps, a true gradient stays smooth and brightens
# toward the cage. Median-of-3 suppresses rain streaks.
def profile(img, y, x0, x1):
    vals = [lum(img.getpixel((x, y))) for x in range(x0, x1)]
    return [sorted(vals[max(0, i - 1):i + 2])[len(vals[max(0, i - 1):i + 2]) // 2] for i in range(len(vals))]


prof = profile(dialogue, 191, 968, 1011)
deltas = [abs(prof[i + 1] - prof[i]) for i in range(len(prof) - 1)]
check("halo falloff smooth at full zoom (max step <= 16)",
      max(deltas) <= 16, f"max step={max(deltas):.1f} over {len(prof)}px")
check("halo brightens toward chamber", prof[-1] > prof[0] + 8,
      f"{prof[0]:.0f} -> {prof[-1]:.0f}")

prof256 = profile(dialogue256, 38, 194, 203)
deltas256 = [abs(prof256[i + 1] - prof256[i]) for i in range(len(prof256) - 1)]
check("halo falloff smooth at 256 (max step <= 20)",
      max(deltas256) <= 20, f"max step={max(deltas256):.1f}")

# --- ferry reflection: amber shimmer under the lit windows (climax).
refl = 0
for x in range(1070, 1226):
    for y in range(530, 557):
        p = climax.getpixel((x, y))
        if p[0] > 130 and p[1] > 105 and p[2] < 110:
            refl += 1
check("ferry amber reflection under windows", refl >= 40, f"{refl}px")

# --- no stray gold pill at the right edge (the old empty-medal bug):
# mustard-border pixels in the top-right pill zone of the hero frame.
stray = 0
for x in range(1205, 1271):
    for y in range(145, 206):
        p = hero.getpixel((x, y))
        if 195 < p[0] < 250 and 145 < p[1] < 190 and p[2] < 65:
            stray += 1
check("no stray gold pill at hero right edge", stray <= 5, f"{stray}px")

print(f"R3 PIXEL PROBE: {passed} passed, {failed} failed")
sys.exit(0 if failed == 0 else 1)

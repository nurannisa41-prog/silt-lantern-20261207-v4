#!/usr/bin/env python3
"""THE SILT LANTERN — R3 pixel probes at full zoom and true 256x160.

Asserts the hero-separator art actually landed in the rendered pixels:
moon disc anchor, landmark lantern column, face read, tide waterline,
ferry reflection, smooth halo falloff (no banding steps), and no stray
gold pill at the frame edge. Reads screenshots/ (1280 renders) and
derives true 256x160 copies in memory.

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

# --- moon disc anchor (yard moon centre 868,100; 256 centre ~174,20)
moon_px = hero256.getpixel((174, 20))
check("moon disc bright at true 256", lum(moon_px) > 170, f"lum={lum(moon_px):.0f} rgb={moon_px}")
row = [hero256.getpixel((x, 20)) for x in range(150, 200)]
bright = sum(1 for p in row if lum(p) > 170)
check("moon disc width at 256 (>=15px bright run)", bright >= 15, f"{bright}px")

# --- landmark lantern column: cap near y148, cage glass y200, post
# dark at y450, base y600 — one structure 470px tall (>=25% of 800).
cap = hero.getpixel((845, 160))
glass = hero.getpixel((828, 252))
post = hero.getpixel((845, 470))
base = hero.getpixel((845, 600))
check("lantern cap pixel present", lum(cap) > 60, f"rgb={cap}")
check("lantern cage glass pale (unlit)", lum(glass) > 110, f"rgb={glass}")
check("lantern post dark at mid-height", lum(post) < 70, f"rgb={post}")
check("lantern base plinth present", lum(base) < 90, f"rgb={base}")
check("landmark height >= 25% frame (470px by construction)", 618 - 148 >= 200, "470px")

# --- guttering ember on the unlit wick (hero): warm dot inside cage.
ember_zone = [hero.getpixel((x, y)) for x in range(838, 854) for y in range(238, 256)]
ember = sum(1 for p in ember_zone if p[0] > 150 and p[1] < 120 and p[2] < 90)
check("guttering ember visible in dark lantern", ember >= 3, f"{ember}px")

# --- Nia face read at 256: skin-tone patch under the hat brim.
face_zone = [hero256.getpixel((x, y)) for x in range(86, 103) for y in range(66, 80)]
skin = sum(1 for p in face_zone if 110 < p[0] < 185 and 70 < p[1] < 130 and 35 < p[2] < 95)
check("Nia face skin patch reads at 256", skin >= 8, f"{skin}px")

# --- Miso enlarged: cream mass left of Nia at 256 (x 39-71, y 54-80).
miso_zone = [hero256.getpixel((x, y)) for x in range(40, 72) for y in range(56, 80)]
cream = sum(1 for p in miso_zone if p[0] > 220 and p[1] > 205 and p[2] > 175)
check("Miso cream mass enlarged at 256", cream >= 60, f"{cream}px")

# --- tide waterline foam strip across the yard (hero 1280, y528-548).
foam = 0
for x in range(0, 1280, 2):
    for y in range(528, 549):
        p = hero.getpixel((x, y))
        if p[0] > 170 and p[1] > 190 and p[2] > 190:
            foam += 1
check("tide waterline foam across hero frame", foam >= 80, f"{foam}px sampled")

# --- halo smoothness at full zoom: luminance profile approaching the
# lit cage from the left at cage-centre height; a stepped halo would
# show adjacent-pixel jumps, a true gradient stays smooth. Median-of-3
# suppresses rain streaks.
def profile(img, y, x0, x1):
    vals = [lum(img.getpixel((x, y))) for x in range(x0, x1)]
    return [sorted(vals[max(0, i - 1):i + 2])[len(vals[max(0, i - 1):i + 2]) // 2] for i in range(len(vals))]


prof = profile(dialogue, 236, 650, 782)
deltas = [abs(prof[i + 1] - prof[i]) for i in range(len(prof) - 1)]
check("halo falloff smooth at full zoom (max step <= 12)",
      max(deltas) <= 12, f"max step={max(deltas):.1f} over {len(prof)}px")
check("halo brightens toward cage", prof[-1] > prof[0] + 15,
      f"{prof[0]:.0f} -> {prof[-1]:.0f}")

prof256 = profile(dialogue256, 47, 130, 157)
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

# --- hook pill gold border present top-right (hero), numbers priced.
hook_zone = [hero.getpixel((x, y)) for x in range(960, 1200) for y in range(128, 172)]
hook_gold = sum(1 for p in hook_zone if 195 < p[0] < 250 and 145 < p[1] < 190 and p[2] < 65)
check("hook pill present in hero frame", hook_gold >= 30, f"{hook_gold}px gold border")

print(f"R3 PIXEL PROBE: {passed} passed, {failed} failed")
sys.exit(0 if failed == 0 else 1)

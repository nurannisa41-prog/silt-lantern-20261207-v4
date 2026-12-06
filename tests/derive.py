#!/usr/bin/env python3
"""THE SILT LANTERN — audit derivatives and lossless PNG optimization.

The submitted screenshots are the browser's raw 1280x800 renders. This
script only derives audit copies (true 256x160, 768 wide, contact sheet,
256 grid) into the audit packet directory, and can losslessly re-encode
a render that would otherwise break the 256 KiB gate cap.

Usage:
  python3 tests/derive.py --optimize <png>...
  python3 tests/derive.py --audit <audit-dir>   (reads screenshots/)
"""

import sys
from pathlib import Path

from PIL import Image, ImageDraw

REPO = Path(__file__).resolve().parent.parent
SHOTS = [
    ("1-hero.png", "hero", "1 HERO"),
    ("2-feedback.png", "feedback", "2 FEEDBACK"),
    ("3-dialogue.png", "dialogue", "3 DIALOGUE"),
    ("4-climax.png", "climax", "4 CLIMAX"),
]


def optimize(path: Path) -> None:
    img = Image.open(path)
    img.save(path, format="PNG", optimize=True)


def audit(out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    frames = {}
    for file_name, name, _label in SHOTS:
        src = Image.open(REPO / "screenshots" / file_name).convert("RGB")
        frames[name] = src
        src.save(out_dir / f"candidate-{name}-1280-v3.png")
        src.resize((768, 480), Image.LANCZOS).save(out_dir / f"candidate-{name}-768-v3.png")
        src.resize((256, 160), Image.LANCZOS).save(out_dir / f"candidate-{name}-256-v3.png")

    # Contact sheet: 2x2 at 384x240 with a label bar over each frame.
    cell_w, cell_h, label_h = 384, 240, 26
    sheet = Image.new("RGB", (cell_w * 2, (cell_h + label_h) * 2), (10, 28, 36))
    draw = ImageDraw.Draw(sheet)
    for i, (_file_name, name, label) in enumerate(SHOTS):
        x = (i % 2) * cell_w
        y = (i // 2) * (cell_h + label_h)
        draw.text((x + 8, y + 6), label, fill=(255, 246, 224))
        sheet.paste(frames[name].resize((cell_w, cell_h), Image.LANCZOS), (x, y + label_h))
    sheet.save(out_dir / "candidate-contact-v3.png")

    # True-size grid: the four frames at exactly 256x160, nothing scaled.
    grid = Image.new("RGB", (512, 320), (10, 28, 36))
    for i, (_file_name, name, _label) in enumerate(SHOTS):
        x = (i % 2) * 256
        y = (i // 2) * 160
        grid.paste(frames[name].resize((256, 160), Image.LANCZOS), (x, y))
    grid.save(out_dir / "candidate-grid256-v3.png")
    print(f"audit derivatives written to {out_dir}")


def main() -> int:
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        return 2
    if args[0] == "--optimize":
        for name in args[1:]:
            optimize(Path(name))
        return 0
    if args[0] == "--audit":
        audit(Path(args[1]))
        return 0
    print(f"unknown mode: {args[0]}")
    return 2


if __name__ == "__main__":
    raise SystemExit(main())

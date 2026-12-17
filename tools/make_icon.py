#!/usr/bin/env python3
"""Draws assets/icon.png in the look of Dima's other Kiosk Satellite plugins.

Orange gradient, a dark pill, a teal disc with a white glyph on the left and a
light outlined glyph on the right, as on the Battery, Uptime, Door and Leak cards.
Here the disc holds a car and the right side a battery with a bolt.
Drawn at four times the final size and scaled down with LANCZOS.
Run from the repository root: python tools/make_icon.py
"""

import os

from PIL import Image, ImageDraw

SIZE = 256
SCALE = 4

TOP = (0xF9, 0xB7, 0x4C)
BOTTOM = (0xD9, 0x7F, 0x21)
PILL = (0x1D, 0x24, 0x29)
DISC = (0x59, 0xAE, 0xAA)
GLYPH = (0xFF, 0xFF, 0xFF)
OUTLINE = (0xD8, 0xE0, 0xE4)


def s(value):
    return int(round(value * SCALE))


def background():
    side = SIZE * SCALE
    image = Image.new("RGB", (side, side))
    draw = ImageDraw.Draw(image)
    for y in range(side):
        t = y / (side - 1)
        draw.line(
            [(0, y), (side - 1, y)],
            fill=tuple(round(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3)),
        )
    return image


def rounded(draw, box, radius, fill=None, outline=None, width=1):
    draw.rounded_rectangle([s(v) for v in box], radius=s(radius), fill=fill, outline=outline, width=s(width))


def poly(draw, points, fill):
    draw.polygon([(s(x), s(y)) for x, y in points], fill=fill)


def main():
    image = background()
    draw = ImageDraw.Draw(image)

    # Dark pill, as on the other cards of the family.
    rounded(draw, (20, 89, 235, 167), 39, fill=PILL)

    # Teal disc on the left with a white car seen from the side.
    cx, cy, r = 67.5, 128, 36
    draw.ellipse([s(cx - r), s(cy - r), s(cx + r), s(cy + r)], fill=DISC)
    rounded(draw, (cx - 23, cy - 3, cx + 23, cy + 11), 6, fill=GLYPH)
    poly(draw, [(cx - 14, cy - 3), (cx - 9, cy - 15), (cx + 5, cy - 15), (cx + 13, cy - 3)], GLYPH)
    poly(draw, [(cx - 10, cy - 4), (cx - 7, cy - 12), (cx - 1, cy - 12), (cx - 1, cy - 4)], DISC)
    poly(draw, [(cx + 2, cy - 4), (cx + 2, cy - 12), (cx + 6, cy - 12), (cx + 10, cy - 4)], DISC)
    for wx in (cx - 13, cx + 13):
        wy, wr = cy + 11, 5.5
        draw.ellipse([s(wx - wr), s(wy - wr), s(wx + wr), s(wy + wr)], fill=GLYPH)
        draw.ellipse([s(wx - 2.5), s(wy - 2.5), s(wx + 2.5), s(wy + 2.5)], fill=DISC)

    # Light outlined battery with a bolt on the right.
    rounded(draw, (150, 111, 195, 145), 7, outline=OUTLINE, width=3)
    rounded(draw, (195, 120, 201, 136), 2.5, fill=OUTLINE)
    poly(draw, [(175, 116), (164, 131), (172, 131), (169, 140), (182, 125), (174, 125)], OUTLINE)

    icon = image.resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "icon.png")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    icon.save(out, "PNG", optimize=True)
    print("wrote", out, icon.size, os.path.getsize(out), "bytes")


if __name__ == "__main__":
    main()

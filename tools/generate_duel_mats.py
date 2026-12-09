"""Duel mats (user, 2026-11-30: "how do I use custom duel mats ... put a background picture there and the UI zones lay on
top of it"). Draws the built-in mats as original abstract art into assets/mats/<id>.jpg; android/web/duel-mats.js lists
them. Deterministic (fixed seeds), so running it again gives the same files. Needs Pillow only.
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/mats'
W, H = 1600, 900


def radial(inner, outer, cx=.5, cy=.5, power=1.4):
    """A radial gradient, drawn small and scaled up (smooth, no numpy needed)."""
    sw, sh = 160, 90
    img = Image.new('RGB', (sw, sh))
    px = img.load()
    for y in range(sh):
        for x in range(sw):
            d = min(1, math.hypot((x / sw - cx) * 1.3, y / sh - cy) / .75) ** power
            px[x, y] = tuple(round(a + (b - a) * d) for a, b in zip(inner, outer))
    return img.resize((W, H), Image.BICUBIC)


def glow(img, draw_fn, blur, alpha=1.0):
    """Draws on a transparent layer, blurs it and lays it over img."""
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(layer))
    if blur:
        layer = layer.filter(ImageFilter.GaussianBlur(blur))
    if alpha < 1:
        layer.putalpha(layer.getchannel('A').point(lambda a: round(a * alpha)))
    return Image.alpha_composite(img.convert('RGBA'), layer)


def centre_line(color):
    """The faint line between the two players' halves."""
    return lambda d: d.line([(W * .04, H / 2), (W * .96, H / 2)], fill=color, width=3)


def midnight_grid():
    img = radial((24, 44, 78), (4, 8, 18))
    def hexes(d):
        r = 46
        for row in range(-1, int(H / (r * 1.5)) + 2):
            for col in range(-1, int(W / (r * math.sqrt(3))) + 2):
                cx = col * r * math.sqrt(3) + (row % 2) * r * math.sqrt(3) / 2
                cy = row * r * 1.5
                pts = [(cx + r * math.cos(math.radians(60 * i + 30)), cy + r * math.sin(math.radians(60 * i + 30))) for i in range(7)]
                d.line(pts, fill=(120, 170, 255, 34), width=2)
    img = glow(img, hexes, 0)
    img = glow(img, centre_line((140, 200, 255, 150)), 6)
    return glow(img, centre_line((200, 230, 255, 120)), 0)


def ember_field():
    img = radial((70, 22, 14), (12, 5, 6), cy=.55)
    rng = random.Random(7)
    def embers(d):
        for _ in range(260):
            x, y, s = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(2, 9)
            d.ellipse([x - s, y - s, x + s, y + s], fill=(255, rng.randint(110, 190), 60, rng.randint(60, 170)))
    img = glow(img, embers, 5)
    rng = random.Random(8)
    def sparks(d):
        for _ in range(140):
            x, y = rng.uniform(0, W), rng.uniform(0, H)
            d.ellipse([x - 1.5, y - 1.5, x + 1.5, y + 1.5], fill=(255, 220, 160, 220))
    img = glow(img, sparks, 0)
    return glow(img, centre_line((255, 150, 80, 140)), 5)


def arcane_rings():
    img = radial((58, 26, 92), (10, 4, 22))
    def rings(d):
        cx, cy = W / 2, H / 2
        for i, r in enumerate(range(90, 900, 70)):
            d.ellipse([cx - r, cy - r * .62, cx + r, cy + r * .62], outline=(200, 150, 255, 70 if i % 2 else 40), width=2)
        for a in range(0, 360, 15):
            x, y = cx + 900 * math.cos(math.radians(a)), cy + 560 * math.sin(math.radians(a))
            d.line([(cx, cy), (x, y)], fill=(180, 130, 255, 22), width=1)
    img = glow(img, rings, 1.5)
    img = glow(img, lambda d: d.ellipse([W / 2 - 140, H / 2 - 90, W / 2 + 140, H / 2 + 90], fill=(190, 120, 255, 90)), 60)
    return glow(img, centre_line((210, 170, 255, 120)), 4)


def jade_stone():
    img = radial((24, 78, 70), (6, 22, 22))
    rng = random.Random(11)
    def blobs(d):
        for _ in range(26):
            x, y, r = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(80, 260)
            shade = rng.choice([(70, 150, 130, 50), (10, 40, 36, 70), (120, 190, 170, 30)])
            d.ellipse([x - r, y - r * .6, x + r, y + r * .6], fill=shade)
    img = glow(img, blobs, 40)
    rng = random.Random(12)
    def veins(d):
        for _ in range(18):
            x, y = rng.uniform(-100, W), rng.uniform(0, H)
            pts = [(x, y)]
            for _ in range(14):
                x += rng.uniform(30, 90)
                y += rng.uniform(-40, 40)
                pts.append((x, y))
            d.line(pts, fill=(200, 240, 225, rng.randint(25, 70)), width=rng.choice([1, 2]))
    img = glow(img, veins, .8)
    return glow(img, centre_line((190, 240, 220, 110)), 4)


def desert_dusk():
    img = radial((150, 92, 70), (34, 18, 40), cy=.35, power=1.1)
    def dunes(d):
        for i in range(9):
            base = H * (.18 + i * .1)
            amp, ph = 22 + i * 4, i * 1.7
            pts = [(x, base + amp * math.sin(x / 210 + ph) + amp * .4 * math.sin(x / 73 + ph * 2)) for x in range(0, W + 20, 20)]
            d.line(pts, fill=(255, 210, 160, 30 + i * 4), width=2)
    img = glow(img, dunes, 1)
    return glow(img, centre_line((255, 220, 170, 120)), 4)


MATS = {
    'midnight-grid': midnight_grid,
    'ember-field': ember_field,
    'arcane-rings': arcane_rings,
    'jade-stone': jade_stone,
    'desert-dusk': desert_dusk,
}


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for key, make in MATS.items():
        make().convert('RGB').save(OUT / f'{key}.jpg', quality=86, optimize=True, progressive=True)
        print('wrote', key)

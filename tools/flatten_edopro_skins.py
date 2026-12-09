"""Flattens the built-in EDOPro skins' backgrounds to a top-down picture of the field (user, 2026-12-01: "check the
rest of the duel fields again, too. a lot of them are misaligned").

Most EDOPro skin backgrounds are a screenshot of EDOPro's own 3D view: the field is painted in EDOPro's camera angle,
so stretched over our screen its zones never meet ours. EDOPro's camera and zones are fixed (gframe/game.h FIELD_X/Y/Z
and CAMERA_*, gframe/materials.cpp vFieldMzone/vFieldSzone), so each picture can be turned back into a top-down view
of the field plane. It is then pinned to the board's zones like a Master Duel field (android/web/edopro-skin.js
alignSkinGrid), with EDOPro's spacing: rogue-skin.json's "grid" is [x0, x1, z0, z1, column step, row step, Monster
row], in EDOPro units with the middle column at x 0 and the player's half at z < 0.

Backgrounds without a field in them (plain art, abstract patterns) stay full-screen pictures. The screenshot is kept
in temp/edopro-skin-screens, so this can run again.

    python tools/flatten_edopro_skins.py            all skins with a painted field
    python tools/flatten_edopro_skins.py colosseum  one skin
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SKINS = ROOT / 'assets/personal/skins'
# The original screenshots (kept out of the game's files, so this can run again).
SCREENS = ROOT / 'temp/edopro-skin-screens'
sys.path.insert(0, str(ROOT / 'tools'))
from convert_md_fields import fill_empty  # noqa: E402

# EDOPro's camera (gframe/game.h, game.cpp BuildProjectionMatrix with keep_aspect_ratio off): it looks from
# (4.2, 8, 7.8) at (4.2, 0, 0), up +z; the view is 1.35 x 0.84 at distance 1, shifted so x/z runs -0.90 .. 0.45.
POS, TARGET = np.array([4.2, 8.0, 7.8]), np.array([4.2, 0.0, 0.0])
ZAX = (TARGET - POS) / np.linalg.norm(TARGET - POS)
XAX = np.cross([0.0, 0.0, 1.0], ZAX)
XAX /= np.linalg.norm(XAX)
YAX = np.cross(ZAX, XAX)
# The field (materials.cpp): Monster zones 1.1 wide from x 1.2, the player's at y 0.8 .. 2.0, Spell & Trap 2.0 .. 3.2;
# the opponent's half mirrored around (3.95, 0).
CX, COL, ROW, MROW = 3.95, 1.1, 1.2, 1.4
# The flattened picture (EDOPro units around the middle column) and its resolution.
BOX = (-13.0, 13.0, -6.5, 7.0)  # x0, x1, z0, z1 (z = -y: the player's half below)
PX = 100
# Backgrounds with no field painted in them: left as they are.
PLAIN = {'darkness', 'dueling-book', 'grey', 'indigo', 'light-flare', 'millennial-destiny', 'rose-pink-g', 'splash',
         'translucent-blue-a'}
# Skins that take their picture from another skin's screenshot: the Classic Playmat mod (convert_md_fields.py --bg)
# uses Yu-Gi-Oh Playmat B's room.
BORROW = {'md-classic-playmat': 'yu-gi-oh-playmat-b'}
# Old YGOPro layouts keep a card-text column at the left of the picture; it is not part of the scene.
LEFT_PANEL = {'dawn-of-a-new-era': .29, 'dawn-of-a-new-era-alt': .29, 'duel-generation': .28, 'joey-the-passion': .28,
              'kaiba-the-revenge': .28, 'master-duel-edit': .29, 'forbidden-memories-a': .2, 'forbidden-memories-b': .29,
              'west-a': .29, 'west-b': .29, 'translucent-blue-b': .29, 'tdsod-c': .29}


def screen(x, y):
    """Field points (x, y on the plane z = 0) -> normalised screen u, v (0..1 from the top left) and whether each lies
    in front of the camera."""
    d = np.stack([x, y, np.zeros_like(x)], -1) - POS
    xv, yv, zv = d @ XAX, d @ YAX, d @ ZAX
    zs = np.where(zv > 1e-6, zv, 1e-6)
    nx = xv / (zs * 0.675) + 1 / 3
    ny = yv / (zs * 0.42)
    return (nx + 1) / 2, (1 - ny) / 2, zv > 0.5


def flatten(src, left=0.0):
    img = np.asarray(src.convert('RGB')).astype(np.float32)
    H, W = img.shape[:2]
    x0, x1, z0, z1 = BOX
    w, h = round((x1 - x0) * PX), round((z1 - z0) * PX)
    gx = x0 + (np.arange(w) + .5) / PX + CX
    gy = -(z1 - (np.arange(h) + .5) / PX)  # field y = -z
    X, Y = np.meshgrid(gx, gy)
    u, v, front = screen(X, Y)
    px, py = u * W - .5, v * H - .5
    ok = front & (u >= left) & (u <= 1) & (v >= 0) & (v <= 1)
    # Bilinear sampling.
    xi, yi = np.clip(np.floor(px), 0, W - 2).astype(int), np.clip(np.floor(py), 0, H - 2).astype(int)
    fx, fy = np.clip(px - xi, 0, 1)[..., None], np.clip(py - yi, 0, 1)[..., None]
    out = (img[yi, xi] * (1 - fx) * (1 - fy) + img[yi, xi + 1] * fx * (1 - fy)
           + img[yi + 1, xi] * (1 - fx) * fy + img[yi + 1, xi + 1] * fx * fy)
    # Past the screenshot the scene continues as a dark blur (fill_empty's coarse levels look blocky on their own),
    # blended in over a short band so the edge does not show.
    from PIL import ImageFilter
    filled = Image.fromarray(fill_empty(out, ok, dim=.45))
    soft = np.asarray(filled.filter(ImageFilter.GaussianBlur(60))).astype(np.float32)
    near = np.asarray(Image.fromarray((ok * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32) / 255
    keep = (np.clip((near - .5) * 2, 0, 1) * ok)[..., None]
    return Image.fromarray(np.clip(out * keep + soft * (1 - keep), 0, 255).astype(np.uint8))


def grid():
    return [*BOX, COL, ROW, MROW]


# Where each zone tile lies in EDOPro units (materials.cpp; the opponent's half mirrored), for the thumbnail.
def tile_boxes():
    box = {}
    for i in range(5):
        box[f'p0-m{i}'] = (1.2 + i * 1.1, 0.8, 2.3 + i * 1.1, 2.0)
        box[f'p0-s{i}'] = (1.2 + i * 1.1, 2.0, 2.3 + i * 1.1, 3.2)
    box['p0-field'] = (0.2, 0.1, 1.0, 1.3)
    for k in list(box):
        x1, y1, x2, y2 = box[k]
        box['p1' + k[2:]] = (2 * CX - x2, -y2, 2 * CX - x1, -y1)
    box['emzL'], box['emzR'] = (2.3, -0.6, 3.4, 0.6), (4.5, -0.6, 5.6, 0.6)
    return box


# The thumbnail (the Cosmetics pickers): the board's part of the flattened picture, 16:9, with the skin's own zone
# tiles where the game draws them.
THUMB = (-7.0, 7.0, -3.9375, 3.9375)


def thumbnail(d, bg):
    x0, x1, z0, z1 = BOX
    tx0, tx1, tz0, tz1 = THUMB
    view = bg.crop((round((tx0 - x0) * PX), round((z1 - tz1) * PX), round((tx1 - x0) * PX), round((z1 - tz0) * PX))).convert('RGB')
    k = 320 / view.width
    view = view.resize((320, 180), Image.LANCZOS)
    for key, (a, b, c, e) in tile_boxes().items():
        f = d / 'tiles' / f'{key}.png'
        if not f.exists():
            continue
        L, R = (a - CX - tx0) * PX * k, (c - CX - tx0) * PX * k
        T, B = (tz1 + b) * PX * k, (tz1 + e) * PX * k  # z = -y
        tile = Image.open(f).convert('RGBA').resize((max(1, round(R - L)), max(1, round(B - T))), Image.LANCZOS)
        view.paste(tile, (round(L), round(T)), tile)
    view.save(d / 'thumb.jpg', quality=82)


def run(ids):
    index_path = SKINS / 'index.json'
    index = json.loads(index_path.read_text(encoding='utf8'))
    by_id = {s['id']: s for s in index['skins']}
    for sid in ids:
        d = SKINS / sid
        shot = SCREENS / f'{BORROW.get(sid, sid)}.jpg'
        if not shot.exists() and sid not in BORROW:
            if not (d / 'bg.jpg').exists():
                print(sid, 'has no background')
                continue
            SCREENS.mkdir(parents=True, exist_ok=True)
            (d / 'bg.jpg').replace(shot)
        if not shot.exists():
            print(sid, 'needs', shot.name, 'first')
            continue
        flat = flatten(Image.open(shot), LEFT_PANEL.get(BORROW.get(sid, sid), 0.0))
        flat.save(d / 'bg.jpg', quality=88)
        thumbnail(d, flat)
        meta_path = d / 'rogue-skin.json'
        meta = json.loads(meta_path.read_text(encoding='utf8'))
        meta['grid'] = grid()
        meta_path.write_text(json.dumps(meta, indent=1) + '\n', encoding='utf8')
        if sid in by_id:
            by_id[sid]['grid'] = grid()
        print(sid, 'flattened')
    index_path.write_text(json.dumps(index, indent=1) + '\n', encoding='utf8')


def main():
    if sys.argv[1:]:
        ids = sys.argv[1:]
    else:
        ids = sorted(p.name for p in SKINS.iterdir() if p.is_dir() and not p.name.startswith('md-') and p.name not in PLAIN
                     and ((SCREENS / f'{p.name}.jpg').exists() or (p / 'bg.jpg').exists())) + sorted(BORROW)
    run(ids)


if __name__ == '__main__':
    main()

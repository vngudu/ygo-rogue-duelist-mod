"""Converts EDOPro skin folders into ready-made duel skins for the game (user, 2026-11-30: "convert the downloaded skins
and put them in a folder, I can load").

    python tools/convert_edopro_skins.py <EDOPro skins folder or one skin folder> <output folder>

Each skin becomes <output>/<skin name>/ with:
  rogue-skin.json   {"format": "rogue-duel-skin", "version": 1, "name", "kind", "tiles": [keys]}
  bg.jpg            the background, at most 1920 px wide (missing when the skin has none)
  tiles/<key>.png   one tile per board zone, cut from the skin's field image
  thumb.jpg         the Cosmetics preview
In the game, Cosmetics > Duel Mat > "Load EDOPro skin folder" takes such a folder (or its files) as it is.

The cutting follows android/web/edopro-skin.js (the in-game converter for raw EDOPro folders) exactly: the same field
image choice, zone spots (edopro gframe/materials.cpp: the field spans x -1..9, y -4..4) and tile keys. Keep them in
step. The output stays on this computer: the skins carry their authors' terms and are never part of the mod's builds.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

Image.MAX_IMAGE_PIXELS = None
NEW = ['field-transparent4', 'field-transparent3', 'field-transparent2', 'field4', 'field3', 'field2']
OLD = ['field-transparent', 'field']
SPEED = ['field-transparentsp4', 'field-transparentsp3', 'field-transparentsp2', 'field-transparentsp',
         'fieldsp4', 'fieldsp3', 'fieldsp2', 'fieldsp']
BG_MAX, TILE_MAX = 1920, 320


def R(x1, y1, x2, y2):
    return (min(x1, x2), min(y1, y2), abs(x2 - x1), abs(y2 - y1))


def mirror(r):
    x, y, w, h = r
    return (7.9 - (x + w), -(y + h), w, h)


def layout(kind):
    z = {}
    for i in range(5):
        z[f'm{i}'] = R(1.2 + i * 1.1, .8, 2.3 + i * 1.1, 2)
        z[f's{i}'] = R(1.2 + i * 1.1, 2, 2.3 + i * 1.1, 3.2)
    if kind == 'speed':
        z.update(field=R(1.3, 1.4, 2.1, 2.6), extra=R(1.3, 2.7, 2.1, 3.9), deck=R(5.8, 2.7, 6.6, 3.9),
                 grave=R(5.8, 1.4, 6.6, 2.6), banished=R(5.8, .1, 6.6, 1.3))
        z.update(m0=z['m1'], m4=z['m3'], s0=z['s1'], s4=z['s3'], pendL=z['s1'], pendR=z['s3'])
    elif kind == 'old':
        z.update(field=R(.2, .1, 1, 1.3), extra=R(.2, 2.7, 1, 3.9), deck=R(6.9, 2.7, 7.7, 3.9), grave=R(6.9, .1, 7.7, 1.3),
                 banished=R(7.9, .1, 8.7, 1.3), pendL=R(.2, 1.4, 1, 2.6), pendR=R(6.9, 1.4, 7.7, 2.6))
    else:
        z.update(field=R(.2, 1.4, 1, 2.6), extra=R(.2, 2.7, 1, 3.9), deck=R(6.9, 2.7, 7.7, 3.9), grave=R(6.9, 1.4, 7.7, 2.6),
                 banished=R(6.9, .1, 7.7, 1.3), pendL=z['s0'], pendR=z['s4'])
    return z


EMZ = {'emzL': R(2.3, -.6, 3.4, .6), 'emzR': R(4.5, -.6, 5.6, .6)}


def has_content(im):
    return im.mode != 'RGBA' or im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox() is not None


def textures(skin):
    t = skin / 'textures'
    folder = t if t.is_dir() else skin
    return {p.stem.lower(): p for p in folder.iterdir() if p.suffix.lower() in ('.png', '.jpg', '.jpeg')}


def convert(skin, out_root):
    files = textures(skin)
    field, kind = None, ''
    for k, names in (('new', NEW), ('old', OLD), ('speed', SPEED)):
        for n in names:
            if n in files:
                im = Image.open(files[n]).convert('RGBA')
                if has_content(im):
                    field, kind = im, k
                    break
        if field:
            break
    bg_file = files.get('bg')
    if not field and not bg_file:
        return None
    name = re.sub(r'[<>:"/\\|?*]', '', skin.name).strip()[:60] or 'EDOPro skin'
    out = out_root / name
    (out / 'tiles').mkdir(parents=True, exist_ok=True)
    bg = None
    if bg_file:
        bg = Image.open(bg_file).convert('RGB')
        if bg.width > BG_MAX:
            bg = bg.resize((BG_MAX, round(bg.height * BG_MAX / bg.width)), Image.LANCZOS)
        bg.save(out / 'bg.jpg', quality=86, optimize=True)
    keys = []
    if field:
        W, H = field.size
        rects = dict(EMZ)
        for k, r in layout(kind).items():
            rects[f'p0-{k}'] = r
            rects[f'p1-{k}'] = mirror(r)
        for key, (x, y, w, h) in rects.items():
            box = ((x + 1) / 10 * W, (y + 4) / 8 * H, (x + w + 1) / 10 * W, (y + h + 4) / 8 * H)
            tile = field.crop(tuple(round(v) for v in box))
            if tile.height > TILE_MAX:
                tile = tile.resize((max(1, round(tile.width * TILE_MAX / tile.height)), TILE_MAX), Image.LANCZOS)
            if has_content(tile):
                tile.save(out / 'tiles' / f'{key}.png', optimize=True)
                keys.append(key)
    thumb = Image.new('RGB', (320, 180), (8, 19, 26))
    if bg:
        s = max(320 / bg.width, 180 / bg.height)
        b = bg.resize((round(bg.width * s), round(bg.height * s)), Image.LANCZOS)
        thumb.paste(b, ((320 - b.width) // 2, (180 - b.height) // 2))
    if field:
        s = min(300 / field.width, 170 / field.height)
        f = field.resize((max(1, round(field.width * s)), max(1, round(field.height * s))), Image.LANCZOS)
        thumb.paste(f, ((320 - f.width) // 2, (180 - f.height) // 2), f)
    thumb.save(out / 'thumb.jpg', quality=80)
    (out / 'rogue-skin.json').write_text(json.dumps(dict(format='rogue-duel-skin', version=1, name=skin.name[:60], kind=kind,
                                                         tiles=keys), ensure_ascii=False, indent=1), encoding='utf8')
    return out, kind, len(keys), bool(bg)


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    skins = [src] if (src / 'textures').is_dir() else sorted(p for p in src.iterdir() if p.is_dir() and (p / 'textures').is_dir())
    done = skipped = 0
    for skin in skins:
        got = convert(skin, dst)
        if got:
            done += 1
            print(f'{skin.name}: {got[1] or "background only"}, {got[2]} tiles{", background" if got[3] else ""}', flush=True)
        else:
            skipped += 1
            print(f'{skin.name}: skipped (no field image and no background)', flush=True)
    print(f'{done} converted, {skipped} skipped -> {dst}')


if __name__ == '__main__':
    main()

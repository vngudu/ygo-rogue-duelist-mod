"""Master Duel duel fields as duel skins (user, 2026-11-30: "is it possible for you to convert the master duel fields to
our game" ... "Yes, try one"). A personal import: the output goes to assets/personal/skins, which release builds leave
out (tools/build_android.py).

    python tools/convert_md_fields.py mat_001 [mat_002 ...]     (or "all")
    python tools/convert_md_fields.py --mod <id> <name> <mat> <bundle or data.unity3d>... [--tex <prefix>] [--bg <picture>]

Master Duel's fields are 3D scenes: per field a near and a far prefab (duel/bg/mat/<mat>/sd/<mat>_near|far.prefab)
of floor meshes, pillars, statues and particle effects. This renders the mesh renderers (no particles, no animated
floor-break pieces) straight from above with their base colour textures, the highest surface winning, and then makes
an EDOPro-style skin of it (tools/convert_edopro_skins.py, android/web/edopro-skin.js):
  bg.jpg          the arena, top-down
  tiles/<key>.png Master Duel's own zone squares (Monster, Spell & Trap, Field, Extra Monster Zones), cut from the
                  render and drawn on our zones; Deck, Extra Deck, GY and banished have no square on Master Duel's mat
  thumb.jpg       the Cosmetics preview
and adds it to assets/personal/skins/index.json as "md-<mat>".

The bundles are found by asset path in Master Duel's LocalData (scanned once into temp/md-fields.json, a few minutes).
Needs UnityPy and numpy.
"""
import json
import math
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MD = Path(r'C:\Program Files (x86)\Steam\steamapps\common\Yu-Gi-Oh!  Master Duel\LocalData')
SCAN = ROOT / 'temp/md-fields.json'
SKINS = ROOT / 'assets/personal/skins'
PX = 24  # render pixels per Master Duel unit
SKIP = ('fog', 'Soul', 'glasses', 'shadow', 'sacrifice', 'object', 'Duplicate', 'branch')
# Height caps (world units above the floor at 0): the background leaves out what hangs over the board (giant hands,
# lights, statues' tops), a zone tile everything above the floor's own relief. Broken-floor pieces lie below the
# intact floor, which hides them (in some fields the real floor pieces are named field_destroy too).
BG_TOP, TILE_TOP = 6.0, 2.5
# Master Duel's zone squares in world units (x right, z towards the opponent), measured on mat_001: five columns 8.6
# apart, Monster rows at z = +-9.5, Spell & Trap rows at +-17.98, Extra Monster Zones at x = +-8.6 on z = 0, the
# Field Zone left of your Monster row (right of the opponent's). Half sizes of the squares.
COLS = [-17.2, -8.6, 0.0, 8.6, 17.2]
HALF = 4.05
FIELD_HALF = (2.6, 3.9)
# The background crop (x0, x1, z0, z1) and its resolution. The game pins this picture to its own zones
# (edopro-skin.js, alignGrid: rogue-skin.json's "grid" is this box), so it is cut wider than the board: past the
# board the scene fills the screen, and further out the game's dark backdrop does (user, 2026-12-01: the fields
# "don't look right" while the picture was simply stretched over the screen).
ARENA = (-72.0, 72.0, -48.0, 48.0)
BG_PX = 16


def scan_one(path):
    import UnityPy
    try:
        env = UnityPy.load(str(path))
        return str(path), [k for k in env.container.keys() if '/duel/bg/mat/' in k.lower()]
    except Exception:
        return str(path), []


def bundles():
    if not SCAN.exists():
        files = [p for p in MD.rglob('*') if p.is_file()]
        print('scanning', len(files), 'Master Duel files once ...', flush=True)
        found = {}
        with ProcessPoolExecutor(max_workers=max(2, (os.cpu_count() or 4) - 1)) as ex:
            for path, hits in ex.map(scan_one, files, chunksize=64):
                if hits:
                    found[path] = hits
        SCAN.parent.mkdir(exist_ok=True)
        SCAN.write_text(json.dumps(found, indent=1), encoding='utf8')
    return json.loads(SCAN.read_text(encoding='utf8'))


def quat_mat(q):
    import numpy as np
    x, y, z, w = q.x, q.y, q.z, q.w
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def parse_obj(text):
    import numpy as np
    v, vt, faces = [], [], []
    for line in text.splitlines():
        p = line.split()
        if not p:
            continue
        if p[0] == 'v':
            v.append([float(a) for a in p[1:4]])
        elif p[0] == 'vt':
            vt.append([float(a) for a in p[1:3]])
        elif p[0] == 'f':
            faces.append([[int(x) - 1 for x in a.split('/')[:2]] for a in p[1:4]])
    return np.array(v), np.array(vt), faces


def triangles(mat, found, broken=False, files=None, tex_prefix=None):
    """World-space textured triangles of the field's mesh renderers; broken=False leaves out the broken-floor pieces
    (names with "destroy"), which in most fields lie over or under the intact floor. files: read these files instead
    of the field's bundles (a mod's replacement bundles); tex_prefix: only renderers whose texture name starts with it
    (a field inside the game's data.unity3d, which has no asset paths)."""
    import numpy as np
    import UnityPy
    tris, texcache = [], {}
    paths = files or [p for p, keys in found.items() if any(f'/mat/{mat}/' in k and k.rsplit('/', 1)[-1].startswith(mat) for k in keys)]
    for path in paths:
        env = UnityPy.load(str(path))
        objs = {o.path_id: o for o in env.objects}
        cache = {}

        def world(o):
            if o.path_id not in cache:
                t = o.read()
                m = np.eye(4)
                m[:3, :3] = quat_mat(t.m_LocalRotation) @ np.diag([t.m_LocalScale.x, t.m_LocalScale.y, t.m_LocalScale.z])
                m[:3, 3] = [t.m_LocalPosition.x, t.m_LocalPosition.y, t.m_LocalPosition.z]
                if t.m_Father and t.m_Father.path_id:
                    m = world(objs[t.m_Father.path_id]) @ m
                cache[o.path_id] = m
            return cache[o.path_id]

        for o in env.objects:
            if o.type.name != 'MeshRenderer':
                continue
            r = o.read()
            go = r.m_GameObject.read()
            if not go.m_IsActive or not r.m_Enabled or any(s in go.m_Name for s in SKIP) or (not broken and 'destroy' in go.m_Name.lower()):
                continue
            comps = {c.component.type.name: c.component for c in go.m_Component}
            mf, tr = comps.get('MeshFilter'), comps.get('Transform')
            if not mf or not tr or not mf.read().m_Mesh.path_id:
                continue
            tex = None
            for mp in r.m_Materials:
                try:
                    m = mp.read()
                    slots = dict(m.m_SavedProperties.m_TexEnvs)
                except Exception:
                    continue
                if m.m_Name.lower().startswith('fxm'):  # effect materials (light beams, fire, shockwaves): not surfaces
                    break
                for key in ('_BaseMap', '_MainTex', '_Texture2D'):
                    s = slots.get(key)
                    if s and s.m_Texture.path_id:
                        try:
                            tex = s.m_Texture.read()
                        except Exception:
                            continue
                        break
                if tex:
                    break
            if tex is None or (tex_prefix and not tex.m_Name.lower().startswith(tex_prefix.lower())):
                continue
            try:  # a mesh in another file (Unity's built-in resources) is left out
                v, vt, faces = parse_obj(mf.read().m_Mesh.read().export())
            except Exception:
                continue
            if not len(v) or not len(vt):
                continue
            v = v * np.array([-1, 1, 1])  # UnityPy's OBJ export mirrors X
            vw = (world(tr) @ np.c_[v, np.ones(len(v))].T).T[:, :3]
            if tex.m_Name not in texcache:
                texcache[tex.m_Name] = np.asarray(tex.image.convert('RGBA'))
            # Effect textures (fxt_: fire, light) and the mostly see-through "_05" overlay sheets (broken-floor and
            # crack layers that the game blends over the floor) are not part of the floor's look.
            if tex.m_Name.lower().startswith('fxt') or ('_05' in tex.m_Name and (texcache[tex.m_Name][..., 3] > 40).mean() < .5):
                continue
            for f in faces:
                tris.append((vw[[a[0] for a in f]], vt[[a[1] for a in f]], tex.m_Name))
    return tris, texcache


def render(tris, texcache, box, top=99.0, px_per=None, fill=False):
    """Orthographic top-down render of box (x0, x1, z0, z1); the far side (+z) at the top. fill: what no mesh covers
    gets the nearest drawn colours, darkened (fill_empty), instead of black."""
    import numpy as np
    from PIL import Image
    x0, x1, z0, z1 = box
    PX = px_per or globals()['PX']
    W, H = round((x1 - x0) * PX), round((z1 - z0) * PX)
    img = np.zeros((H, W, 3), np.uint8)
    depth = np.full((H, W), -1e9)
    for P, UV, key in tris:
        if P[:, 1].min() > top:
            continue
        tex = texcache[key]
        th, tw = tex.shape[:2]
        px, py = (P[:, 0] - x0) * PX, (z1 - P[:, 2]) * PX
        mnx, mxx = max(0, math.floor(px.min())), min(W - 1, math.ceil(px.max()))
        mny, mxy = max(0, math.floor(py.min())), min(H - 1, math.ceil(py.max()))
        if mnx > mxx or mny > mxy:
            continue
        den = (py[1] - py[2]) * (px[0] - px[2]) + (px[2] - px[1]) * (py[0] - py[2])
        if abs(den) < 1e-9:
            continue
        gx, gy = np.meshgrid(np.arange(mnx, mxx + 1) + .5, np.arange(mny, mxy + 1) + .5)
        a = ((py[1] - py[2]) * (gx - px[2]) + (px[2] - px[1]) * (gy - py[2])) / den
        b = ((py[2] - py[0]) * (gx - px[2]) + (px[0] - px[2]) * (gy - py[2])) / den
        c = 1 - a - b
        inside = (a >= -1e-6) & (b >= -1e-6) & (c >= -1e-6)
        if not inside.any():
            continue
        y = a * P[0, 1] + b * P[1, 1] + c * P[2, 1]
        sub = depth[mny:mxy + 1, mnx:mxx + 1]
        u = (a * UV[0, 0] + b * UV[1, 0] + c * UV[2, 0]) % 1.0
        v = (a * UV[0, 1] + b * UV[1, 1] + c * UV[2, 1]) % 1.0
        tx, ty = np.clip((u * tw).astype(int), 0, tw - 1), np.clip(((1 - v) * th).astype(int), 0, th - 1)
        win = inside & (y > sub) & (tex[ty, tx, 3] > 40)
        sub[win] = y[win]
        img[mny:mxy + 1, mnx:mxx + 1][win] = tex[ty, tx, :3][win]
    if fill:
        img = fill_empty(img, depth > -1e9)
    return Image.fromarray(img)


def fill_empty(img, drawn, dim=.55):
    """Push-pull fill: every pixel no mesh drew takes the average colour of the nearest drawn ones (from coarser and
    coarser halvings of the picture), darkened by dim. Past a field's scenery the background then continues it as a
    dark blur instead of black (the board is tilted in some Duel Looks, so its picture shows beyond the scene)."""
    import numpy as np
    c, w = img.astype(np.float64) * drawn[..., None], drawn.astype(np.float64)
    levels = []
    while min(c.shape[:2]) > 1:
        levels.append((c, w))
        h, wd = c.shape[:2]
        h2, w2 = (h + 1) // 2, (wd + 1) // 2
        c = np.pad(c, ((0, h2 * 2 - h), (0, w2 * 2 - wd), (0, 0))).reshape(h2, 2, w2, 2, 3).sum((1, 3))
        w = np.pad(w, ((0, h2 * 2 - h), (0, w2 * 2 - wd))).reshape(h2, 2, w2, 2).sum((1, 3))
    col = c / np.maximum(w, 1e-9)[..., None]
    for c0, w0 in reversed(levels):
        up = np.repeat(np.repeat(col, 2, 0), 2, 1)[:c0.shape[0], :c0.shape[1]]
        a = np.clip(w0, 0, 1)[..., None]
        col = c0 / np.maximum(w0, 1e-9)[..., None] * a + up * (1 - a)
    out = np.where(drawn[..., None], img, col * dim)
    return np.clip(out, 0, 255).astype(np.uint8)


def coverage(tris, texcache):
    """Share of the zone squares' area that the render covers (black where nothing was drawn)."""
    import numpy as np
    if not tris:
        return 0
    seen = []
    for key, (x, z, hw, hd) in zones().items():
        if key.startswith('p0-m') or key.startswith('p1-s') or key.startswith('emz'):
            seen.append((np.asarray(render(tris, texcache, (x - hw, x + hw, z - hd, z + hd), TILE_TOP)).max(2) > 6).mean())
    return float(np.mean(seen))


def zones():
    """Tile key -> (x, z, half width, half depth) in Master Duel units; the opponent's half mirrored."""
    z = {}
    for i, x in enumerate(COLS):
        z[f'p0-m{i}'] = (x, -9.5, HALF, HALF)
        z[f'p0-s{i}'] = (x, -17.98, HALF, HALF)
        z[f'p1-m{i}'] = (-x, 9.5, HALF, HALF)
        z[f'p1-s{i}'] = (-x, 17.98, HALF, HALF)
    z['p0-field'] = (-25.05, -9.5, *FIELD_HALF)
    z['p1-field'] = (25.05, 9.5, *FIELD_HALF)
    z['p0-pendL'], z['p0-pendR'] = z['p0-s0'], z['p0-s4']
    z['p1-pendL'], z['p1-pendR'] = z['p1-s0'], z['p1-s4']
    z['emzL'] = (-8.6, 0.0, HALF, HALF)
    z['emzR'] = (8.6, 0.0, HALF, HALF)
    return z


def convert(mat, found, sid=None, name=None, files=None, tex_prefix=None, bg_file=None):
    """One field as a skin. sid/name: the skin's id and name (default md-<mat>, "Master Duel field <n>"); files and
    tex_prefix: see triangles (modded fields); bg_file: a picture to use as the background instead of the render."""
    from PIL import Image
    tris, texcache = triangles(mat, found, files=files, tex_prefix=tex_prefix)
    if coverage(tris, texcache) < .97:  # the field's floor itself is made of "destroy" pieces (mat_006)
        tris, texcache = triangles(mat, found, broken=True, files=files, tex_prefix=tex_prefix)
    if not tris:
        print(mat, ': no field meshes found')
        return None
    sid = sid or 'md-' + mat.replace('_', '-')
    out = SKINS / sid
    (out / 'tiles').mkdir(parents=True, exist_ok=True)
    bg = Image.open(bg_file).convert('RGB') if bg_file else render(tris, texcache, ARENA, BG_TOP, BG_PX, fill=True)
    bg.save(out / 'bg.jpg', quality=88, optimize=True)
    keys = []
    for key, (x, z, hw, hd) in zones().items():
        tile = render(tris, texcache, (x - hw, x + hw, z - hd, z + hd), TILE_TOP)
        # The opponent's tiles stay as rendered (not turned like EDOPro's): they lie on the background's own zones.
        tile.save(out / 'tiles' / f'{key}.png', optimize=True)
        keys.append(key)
    thumb = Image.new('RGB', (320, 180), (8, 19, 26))
    view = bg if bg_file else bg.crop((round((ARENA[1] - 40) * BG_PX), round((ARENA[3] - 22.5) * BG_PX),
                                       round((ARENA[1] + 40) * BG_PX), round((ARENA[3] + 22.5) * BG_PX)))  # the board
    s = max(320 / view.width, 180 / view.height)
    b = view.resize((round(view.width * s), round(view.height * s)), Image.LANCZOS)
    thumb.paste(b, ((320 - b.width) // 2, (180 - b.height) // 2))
    thumb.save(out / 'thumb.jpg', quality=80)
    name = name or f"Master Duel field {mat.split('_')[-1]}"
    grid = None if bg_file else list(ARENA)  # a picture of one's own is not a render of the field
    (out / 'rogue-skin.json').write_text(json.dumps(dict(format='rogue-duel-skin', version=1, name=name, kind='new', tiles=keys, grid=grid),
                                                    indent=1), encoding='utf8')
    index = SKINS / 'index.json'
    data = json.loads(index.read_text(encoding='utf8')) if index.exists() else dict(skins=[])
    data['skins'] = [s for s in data['skins'] if s['id'] != sid] + [dict(id=sid, name=name, kind='new', bg=True, tiles=keys, **({'grid': grid} if grid else {}))]
    data['note'] = ('Personal import: EDOPro skins (Lahrenheit skin pack, tools/convert_edopro_skins.py) and Master Duel '
                    'fields (tools/convert_md_fields.py). Not in release builds.')
    index.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf8')
    print(mat, '->', out, len(tris), 'triangles', len(keys), 'tiles', flush=True)
    return out


def main():
    found = bundles()
    if sys.argv[1:2] == ['--mod']:
        # --mod <id> <name> <mat> <file>... [--tex <prefix>] [--bg <picture>]: a modded field (user, 2026-11-30)
        args = sys.argv[2:]
        opt = lambda k: args[args.index(k) + 1] if k in args else None
        tex, bgf = opt('--tex'), opt('--bg')
        for k in ('--tex', '--bg'):
            if k in args:
                i = args.index(k)
                del args[i:i + 2]
        sid, name, mat, files = args[0], args[1], args[2], args[3:]
        convert(mat, found, sid='md-' + sid, name=name, files=files, tex_prefix=tex, bg_file=bgf)
        return
    mats = sys.argv[1:] or sys.exit(__doc__)
    if mats == ['all']:
        mats = sorted({k.split('/duel/bg/mat/')[1].split('/')[0] for v in found.values() for k in v if '/duel/bg/mat/mat_' in k})
    for m in mats:
        try:
            convert(m, found)
        except Exception as e:  # one field that cannot be read does not stop the others
            print(m, ': failed,', type(e).__name__, e, flush=True)


if __name__ == '__main__':
    main()

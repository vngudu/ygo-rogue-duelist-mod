"""Imports the Duel Puzzles of the fan game "Duelist World" as personal assets (user, 2026-12-08: "I would prefer, if you
copy the puzzles from duelist world").

Duelist World ships Project Ignis' canon puzzle collection (EDOPro puzzle scripts, AGPL-3.0, COPYING kept with them):
reproductions of the puzzles of GX Spirit Caller, Nightmare Troubadour, the World Championship games, Duel Links and
RUSH DUEL Dawn of the Battle Royale, plus tutorials and community puzzles. Reads the 7-Zip archive Duelist World.exe
(it is never run) or a folder already extracted from it, and writes assets/personal/puzzles:
  scripts/<id>.lua  the puzzle's own script; alternate-art card IDs are changed to the main card, the only change
  index.json        {puzzles: [{id, title, group, folder, mode, rules, lp, rival, intro, objective, complexity, hint,
                     solution, script, cards}]} in Duelist World's order (data/canon_puzzles.lua)
  COPYING, SOURCE.md
A puzzle that needs a card this game doesn't have (name, data, script) is left out; tools/test_puzzles.mjs then loads
every kept puzzle in the engine; the ones that fail to load, or that giving up does not lose, are left out too.

    python -B tools/import_duelist_world_puzzles.py "C:/Users/vietn/Downloads/Duelist World.exe"
    python -B tools/import_duelist_world_puzzles.py <folder holding "Duelist World">
"""
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'android/web'
OUT = ROOT / 'assets/personal/puzzles'
SEVEN_ZIP = Path('C:/Program Files/7-Zip/7z.exe')
NODE = Path('C:/Program Files/nodejs/node.exe')
WANTED = ['Duelist World/assets/puzzles/canon/*', 'Duelist World/data/canon_puzzles.lua']
GROUP_NAMES = {'RUSH DUEL Dawn of the Battle Royale!!': 'RUSH DUEL: Dawn of the Battle Royale'}
LOCATIONS = {'LOCATION_HAND': 'hand', 'LOCATION_MZONE': 'monsters', 'LOCATION_SZONE': 'spells', 'LOCATION_FZONE': 'spells',
             'LOCATION_PZONE': 'spells', 'LOCATION_GRAVE': 'grave', 'LOCATION_REMOVED': 'banished', 'LOCATION_EXTRA': 'extra',
             'LOCATION_DECK': 'deck'}
ADD = re.compile(r'Debug\.Add(?:Maximum)?Card\(\s*(\d+)\s*,\s*(\d)\s*,\s*(\d)\s*,\s*(LOCATION_\w+)\s*,\s*(\d+)\s*,\s*(POS_\w+)')


def source_folder(arg, tmp):
    path = Path(arg)
    if path.is_dir():
        base = path if (path / 'assets/puzzles/canon').exists() else path / 'Duelist World'
        if not (base / 'assets/puzzles/canon').exists():
            raise SystemExit(f'No assets/puzzles/canon in {path}')
        return base
    if not SEVEN_ZIP.exists():
        raise SystemExit('7-Zip is needed to read the archive: ' + str(SEVEN_ZIP))
    subprocess.run([str(SEVEN_ZIP), 'x', str(path), f'-o{tmp}', *WANTED, '-r', '-y'], check=True, stdout=subprocess.DEVNULL)
    return Path(tmp) / 'Duelist World'


def catalog(base):
    """Duelist World's own list of the playable puzzles (data/canon_puzzles.lua), in its order."""
    text = (base / 'data/canon_puzzles.lua').read_text(encoding='utf8')
    rows = []
    for line in text.splitlines():
        fields = dict(re.findall(r'(\w+)="((?:[^"\\]|\\.)*)"', line))
        if fields.get('path', '').endswith('.lua'):
            rows.append(fields)
    return rows


def clean_title(name):
    name = re.sub(r'\.lua$', '', name)
    name = re.sub(r'^\[[^\]]*\]\s*', '', name)            # [WCS2006] / [RUSH] / [GX_Spirit_Caller]
    name = re.sub(r'^Naim_DuelLinks_', 'Duel Links ', name)
    name = re.sub(r'^(?:[A-Z]?\d+[a-z]?)_', '', name)       # B01_ / 01_
    name = name.replace('_', ' ').strip()
    return re.sub(r'\s+', ' ', name)


def message(text):
    """The --[[message ... ]] block: the description, the LP lines, Complexity and Objective."""
    m = re.search(r'--\[\[message(.*?)\]\]', text, re.S)
    lines = [l.strip() for l in (m.group(1) if m else '').splitlines()]
    intro, objective, complexity = [], '', ''
    for line in lines:
        if not line:
            continue
        low = line.lower()
        if low.startswith('objective'):
            objective = line.split(':', 1)[-1].strip()
        elif low.startswith('complexity'):
            complexity = line.split(':', 1)[-1].strip().rstrip('.')
        elif 'starting lp' in low or low.startswith('your lp') or low.startswith("opponent's lp"):
            continue
        else:
            intro.append(line)
    return ' '.join(intro), objective, complexity


def solution(text):
    """The written solution: the comment block after the script that says Solution."""
    for block in re.findall(r'--\[\[(.*?)\]\]', text, re.S):
        if re.search(r'solution', block, re.I) and not block.lstrip().startswith('message'):
            lines = [l.strip() for l in block.splitlines()]
            keep = [l for l in lines if l and not re.fullmatch(r'[*=\-]+|solution', l, re.I)]
            return '\n'.join(keep)
    return ''


def rules_of(text, mode):
    m = re.search(r'Debug\.ReloadFieldBegin\(([^)]*)\)', text)
    args = (m.group(1) if m else '').replace(' ', '').split(',')
    flags, rule = args[0], (args[1] if len(args) > 1 else '')
    if mode == 'rush' or 'DUEL_MODE_RUSH' in flags:
        return {'rush': True}
    zones = {'1': 'mr1', '2': 'mr2', '3': 'mr3', '4': 'mr4', '5': 'mr5'}.get(rule, 'mr3')
    return {'zones': zones, 'speed': True} if mode == 'speed' or 'DUEL_MODE_SPEED' in flags else {'zones': zones}


def lp_of(text):
    lp = [8000, 8000]
    for p, value in re.findall(r'Debug\.SetPlayerInfo\(\s*(\d)\s*,\s*(\d+)', text):
        lp[int(p)] = int(value)
    end = text.find('Debug.ReloadFieldEnd')
    for p, value in re.findall(r'Duel\.SetLP\(\s*(\d)\s*,\s*(\d+)\s*\)', text[end:] if end >= 0 else text):
        lp[int(p)] = int(value)
    return lp


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    data = json.loads((WEB / 'engine-data.json').read_text(encoding='utf8'))
    scripts = json.loads((WEB / 'scripts.json').read_text(encoding='utf8'))
    meta = json.loads((WEB / 'content.json').read_text(encoding='utf-8-sig'))
    named = {c['id'] for c in meta['cards'] + meta['tokenCards'] + meta.get('gauntletCards', [])}

    def canon(cid):
        alias = (data.get(str(cid)) or {}).get('alias')
        return alias if alias and alias in named else cid

    def usable(cid):
        d = data.get(str(cid))
        if not d or cid not in named:
            return False
        normal = d['type'] & 0x10 and not d['type'] & 0x20 or d['type'] & 0x4000  # Normal Monsters and tokens need no script
        return bool(normal or f'c{cid}.lua' in scripts)

    with tempfile.TemporaryDirectory() as tmp:
        base = source_folder(sys.argv[1], tmp)
        if OUT.exists():
            shutil.rmtree(OUT)
        (OUT / 'scripts').mkdir(parents=True)
        kept, skipped = [], {}
        for row in catalog(base):
            path = base / row['path']
            text = path.read_text(encoding='utf8', errors='replace')
            cards = [(int(a), int(b), l, int(s), pos) for a, b, _, l, s, pos in ADD.findall(text)]
            missing = sorted({canon(c[0]) for c in cards if not usable(canon(c[0]))})
            if not cards or missing:
                skipped[row['path']] = missing
                continue
            # 'pz-' first: the asset sync skips files whose names start with 'gx' (tools/build_android.py).
            pid = 'pz-' + re.sub(r'[^a-z0-9]+', '-', (row['group'][:12] + '-' + row.get('folder', '')[:3] + '-' + clean_title(Path(row['path']).name)).lower()).strip('-')[:45]
            n = 2
            while any(p['id'] == pid for p in kept):
                pid = pid[:45] + f'-{n}'
                n += 1
            script = ADD.sub(lambda m: m.group(0).replace(m.group(1), str(canon(int(m.group(1)))), 1), text)
            (OUT / 'scripts' / f'{pid}.lua').write_text(script, encoding='utf8')
            intro, objective, complexity = message(text)
            zones = {}
            for cid, owner, loc, seq, pos in cards:
                side = 'you' if owner == 0 else 'opponent'
                zones.setdefault(side, {}).setdefault(LOCATIONS.get(loc, 'other'), []).append(
                    {'id': canon(cid), **({'pos': 'set'} if 'FACEDOWN' in pos and loc in ('LOCATION_MZONE', 'LOCATION_SZONE') else {'pos': 'def'} if 'DEFENSE' in pos else {})})
            rival = re.search(r'Debug\.SetAIName\("([^"]*)"\)', text)
            hint = re.search(r'Debug\.ShowHint\("([^"]*)"\)', text)
            kept.append(dict(id=pid, title=clean_title(Path(row['path']).name), group=GROUP_NAMES.get(row['group'], row['group']),
                             folder=re.sub(r'^\d+[_ ]', '', row.get('folder', '')).replace('_', ' '), mode=row.get('mode', 'standard'),
                             rules=rules_of(text, row.get('mode')), lp=lp_of(text), rival=rival.group(1) if rival else '',
                             intro=intro, objective=objective or (hint.group(1) if hint else 'Win this turn.'), complexity=complexity,
                             solution=solution(text), script=f'scripts/{pid}.lua', cards=zones))
        (OUT / 'index.json').write_text(json.dumps({'source': 'Project Ignis canon puzzles, from Duelist World', 'puzzles': kept}, ensure_ascii=False, indent=0), encoding='utf8')
        canon_dir = base / 'assets/puzzles/canon'
        shutil.copy2(canon_dir / 'COPYING', OUT / 'COPYING')
        (OUT / 'SOURCE.md').write_text(
            '# Duel Puzzles\n\nProject Ignis (EDOPro) canon puzzle collection, as shipped in the fan game Duelist World '
            '(assets/puzzles/canon). Licensed under the GNU Affero General Public License v3 (COPYING).\n\n'
            'Imported by tools/import_duelist_world_puzzles.py. The only change to the scripts: alternate-art card IDs are '
            'replaced by the main card\'s ID, so the cards show with their names and images in this game.\n', encoding='utf8')
    print(f'{len(kept)} puzzles imported, {len(skipped)} left out for cards this game does not have.')
    # Load every puzzle in the engine; the ones that fail are left out.
    result = subprocess.run([str(NODE), str(ROOT / 'tools/test_puzzles.mjs'), '--json'], cwd=ROOT, capture_output=True, text=True)
    try:
        bad = set(json.loads(result.stdout.strip().splitlines()[-1])['failed'])
    except (ValueError, IndexError, KeyError):
        raise SystemExit('The puzzle check did not run:\n' + result.stdout[-2000:] + result.stderr[-2000:])
    if bad:
        kept = [p for p in kept if p['id'] not in bad]
        for pid in bad:
            (OUT / 'scripts' / f'{pid}.lua').unlink(missing_ok=True)
        (OUT / 'index.json').write_text(json.dumps({'source': 'Project Ignis canon puzzles, from Duelist World', 'puzzles': kept}, ensure_ascii=False, indent=0), encoding='utf8')
    print(f'{len(bad)} more left out: they fail to load in this engine, or giving up does not lose them. {len(kept)} puzzles kept.')


if __name__ == '__main__':
    main()

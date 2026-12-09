"""Import Yu-Gi-Oh! Studio's duelist library as card suggestions for the campaign planner.

Reads <Studio folder>/app/data/duelists.json and writes a compact copy to dependencies/ygostudio/duelists.json
(gitignored), with their portraits in dependencies/ygostudio/portraits/: every duelist's id, name, series, portrait
file and description, and per source (anime, manga, legacy, tag_force,
duel_links_voice, custom) the cards as [passcode, name]. The planner matches the cards to its own database and the
duelists to its characters, and shows them as suggestions next to the tags you set yourself.

Usage: python -B tools/campaign_planner/import_studio.py "C:/path/to/YugiohStudio-6.0-Windows"
"""
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'dependencies' / 'ygostudio' / 'duelists.json'


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1])
    if src.is_dir():
        src = src / 'app' / 'data' / 'duelists.json'
    data = json.loads(src.read_text(encoding='utf-8-sig'))
    duelists = []
    for d in data['duelists']:
        if str(d.get('archived')).lower() == 'true':
            continue
        sources = {}
        for key, col in (d.get('collections') or {}).items():
            cards = [[str(c.get('card_id') or ''), c.get('name') or ''] for c in col.get('cards') or []]
            if cards:
                sources[key] = cards
        duelists.append({'id': d['id'], 'name': d.get('name', d['id']), 'series': d.get('series', ''), 'sources': sources,
                         'portrait': d.get('portrait') or '', 'description': d.get('description') or ''})
    OUT.parent.mkdir(parents=True, exist_ok=True)
    # Portraits (app/portraits/<file>) go next to the data, for characters imported into the planner.
    portraits = src.parent.parent / 'portraits'
    if portraits.is_dir():
        target = OUT.parent / 'portraits'
        target.mkdir(exist_ok=True)
        copied = 0
        for d in duelists:
            f = portraits / d['portrait'] if d['portrait'] else None
            if f and f.is_file() and f.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp'):
                if not (target / f.name).exists() or (target / f.name).stat().st_size != f.stat().st_size:
                    shutil.copyfile(f, target / f.name); copied += 1
            else:
                d['portrait'] = ''
        print(f'Portraits: {sum(1 for d in duelists if d["portrait"])} available, {copied} copied to {target.relative_to(ROOT)}')
    OUT.write_text(json.dumps({'source': 'Yu-Gi-Oh! Studio duelist library', 'generated': data.get('generated_at', ''),
                               'note': data.get('sources_note', ''), 'duelists': duelists}, ensure_ascii=False, separators=(',', ':')),
                   encoding='utf8')
    links = sum(len(c) for d in duelists for c in d['sources'].values())
    print(f'Wrote {OUT.relative_to(ROOT)}: {len(duelists)} duelists, {sum(1 for d in duelists if d["sources"])} with cards, {links} card links')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()

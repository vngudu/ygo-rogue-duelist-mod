"""Xyz Materials badge on the field (Locals Gauntlet levels 39+, 2026-11-29): an Xyz Monster shows how many materials
are attached, like the Spell Counter badge. Adds the hover text pattern to the catalog and all 8 languages."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
KEY = '{0} Xyz Materials'
TEXT = {'de': '{0} Xyz-Materialien', 'es': '{0} Materiales Xyz', 'fr': '{0} Matériels Xyz', 'it': '{0} Materiali Xyz',
        'ja': 'エクシーズ素材 {0} 個', 'ko': '엑시즈 소재 {0}개', 'pt': '{0} Matérias Xyz', 'zh': '{0} 个超量素材'}


def main():
    for lang, text in TEXT.items():
        path = ROOT / f'data/i18n/ui/{lang}.json'
        table = json.loads(path.read_text(encoding='utf-8-sig'))
        table[KEY] = text
        path.write_text(json.dumps(table, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')
    path = ROOT / 'data/i18n/catalog.json'
    catalog = json.loads(path.read_text(encoding='utf-8-sig'))
    if not any(r.get('en') == KEY for r in catalog):
        catalog.append({'group': 'ui', 'en': KEY, 'kind': 'pattern', 'ctx': 'hover text (title), Xyz Materials badge, 2026-11-29'})
    path.write_text(json.dumps(catalog, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')


if __name__ == '__main__':
    main()

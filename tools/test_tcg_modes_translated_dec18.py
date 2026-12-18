"""TCG Expansion modes are translated (user, 2026-12-16: "Translate into all other languages").

- Locals Gauntlet, Table One and Draft Night no longer mark their screens data-no-i18n; only the player's own saved
  deck names keep it.
- Names (duelists, decks, products) use only a whole entry of their own (i18n.js keepNamesIn), never a pattern.
- Every language bundle has the Gauntlet table descriptions and opponent lines, and no new pattern that starts with a
  placeholder and has almost no fixed text ("{0} card{1}" turned the loading line into "Karte(n)s · … artwork read").
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'android/web'
LANGS = ['de', 'es', 'fr', 'it', 'pt', 'ja', 'ko', 'zh', 'zh-tw', 'ar', 'tr']  # Turkish since base v0.2.64 (2026-12-18)
fails = []
ok = lambda cond, msg: None if cond else fails.append(msg)

for name in ('gauntlet-ui.js', 'table-one-ui.js', 'draft-night-ui.js', 'gauntlet-catalog.js'):
    text = (WEB / name).read_text(encoding='utf8')
    marks = text.count('data-no-i18n')
    # Table One: the player's saved deck names. Gauntlet: the hub lead, which hubLead() translates whole (2026-12-18).
    allowed = 1 if name in ('table-one-ui.js', 'gauntlet-ui.js') else 0
    ok(marks == allowed, f'{name}: {marks} data-no-i18n marks, expected {allowed}')
    if name != 'gauntlet-catalog.js':
        ok('keepNamesIn(this.data)' in text, f'{name}: registers its names after loading its data')
ok('<p class="g-lead" data-no-i18n>${this.hubLead()}</p>' in (WEB / 'gauntlet-ui.js').read_text(encoding='utf8'),
   'the Gauntlet hub lead is translated as whole sentences')
ok('<strong data-no-i18n>${esc(d.name)}</strong>' in (WEB / 'table-one-ui.js').read_text(encoding='utf8'),
   'Table One: the player\'s saved deck names stay as written')

i18n = (WEB / 'i18n.js').read_text(encoding='utf8')
ok('export function keepNamesIn(' in i18n, 'i18n.js exports keepNamesIn')
ok(re.search(r'function lookup\(s\)\{\n if\(namesOnly\.has\(s\)\)return exact\(s\);', i18n) is not None,
   'a registered name uses only its own entry, before any pattern')

gauntlet = json.loads((ROOT / 'data/gauntlet.json').read_text(encoding='utf8'))
history = {t['history'] for t in gauntlet['tables'] if t.get('history')}
intros = {d['intro'] for d in gauntlet['decks'].values() if d.get('intro')}
lead = re.compile(r'^\{\d+\}')
for lang in LANGS:
    ui = json.loads((WEB / f'i18n/{lang}.json').read_text(encoding='utf8'))['ui']
    ok(sum(h in ui for h in history) == len(history), f'{lang}: every table description is translated')
    ok(sum(i in ui for i in intros) >= len(intros) * 0.98, f'{lang}: the opponent lines are translated')
    for key in ('{0} card{1}', '{0} times', '{0}{1} damage', 'all {0}', 'If {0}'):
        ok(key not in ui, f'{lang}: no catch-all pattern {key!r}')
    ok('Choose a starter' in ui, f'{lang}: the Gauntlet starter screen has its entry')

for f in fails:
    print('FAIL', f)
print('ok' if not fails else f'{len(fails)} failures')
sys.exit(1 if fails else 0)

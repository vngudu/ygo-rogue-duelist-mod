"""The Gauntlet card tile (gauntlet-ui.js tile(), also used by Table One and Draft Night) writes its own data-*
attributes and then the caller's. A browser keeps the first of two equal attributes, so a tile attribute named like a
caller's silently wins: 1.0.6 added data-kind (card type, for the E-ink SPELL/TRAP labels) while the shop passes
data-kind="buy"/"protect", and buying and protecting stopped working (user, 2026-12-15). The tile's own attributes must
not share a name with any attribute a caller passes."""
import re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
web = ROOT / 'android/web'
src = (web / 'gauntlet-ui.js').read_text(encoding='utf8')
line = next(l for l in src.split('\n') if '<button class="g-card' in l and '${attr}' in l)
own = set(re.findall(r'\s(data-[\w-]+)="', line.split('${attr}')[0]))
assert own and 'data-kind' not in own, own
assert 'data-ctype' in own
passed = set()
for f in ('gauntlet-ui.js', 'table-one-ui.js', 'draft-night-ui.js'):
    text = (web / f).read_text(encoding='utf8')
    for m in re.finditer(r'(?<!\s)cardTile\((?!id,\{attr)', text):
        # the options object of each call: its attr string carries the caller's attributes
        passed |= set(re.findall(r'(data-[\w-]+)=', text[m.end():m.end() + 400].split('cardTile(')[0]))
clash = own & passed
assert 'data-kind' in passed and not clash, (passed, clash)
css = (web / 'eink.css').read_text(encoding='utf8')
assert '.g-card[data-ctype=spell]' in css and '.g-card[data-kind=' not in css
print('PASS: card tile attributes', sorted(own), 'never clash with', sorted(passed))

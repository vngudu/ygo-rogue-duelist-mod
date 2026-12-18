"""Locals Gauntlet, two reports from Discord (2026-12-16, ledrax, Free run with a growing pool at table 20-A):

1. "Every win it return automaticly a the very first table and ban list in deckbuilding is locked on this table".
   A Free run keeps cleared tables open; the next table now comes first (the map selects it, the run's banlist is its
   banlist), and the deck builder checks the banlist of the table selected on the map.
2. "addin' or removin' a card take 2 to 3 min" with about 1,000 pool cards on a Galaxy S23. The deck builder's pool is
   shown in pages and a tap rewrites only the deck part and that card's tile.
"""
import re, sys, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import gauntlet as G

D = G.data()
s = G.load(); s['run'] = None
run = G.new_run(s, dict(free=True))
G.choose_starter(s, run['offers'][0]); G.choose_start_focus(s, s['run']['start_offers'][0])
chain = G.run_chain(run)
first = chain[0]['id']
# Clear tables until the next one has another banlist than the first.
n = 0
while chain[n]['banlist'] == chain[0]['banlist']:
    run['tables'][chain[n]['id']] = 'cleared'; n += 1
run['tables'][chain[n - 1]['id']] = 'cleared'
nxt = chain[n]
open_ids = [t['id'] for t in G.available_tables(run)]
assert open_ids[0] == nxt['id'], ('the next table comes first', open_ids[:3], nxt['id'])
assert first in open_ids, 'cleared tables stay open in a Free run'
assert G.current_banlist(run) == nxt['banlist'] != chain[0]['banlist'], 'the run checks the next table\'s banlist'
assert G.view(s)['run']['available'][0] == nxt['id']
# A normal run: only the next table.
s2 = G.load(); s2['run'] = None
r2 = G.new_run(s2, {}); G.choose_starter(s2, r2['offers'][0]); G.choose_start_focus(s2, s2['run']['start_offers'][0])
r2['tables'][first] = 'cleared'
assert [t['id'] for t in G.available_tables(r2)] == [G.run_chain(r2)[1]['id']]

ui = (ROOT / 'android/web/gauntlet-ui.js').read_text(encoding='utf8')
# The deck builder's banlist is the selected table's.
assert re.search(r"deckBanlist\(\)\{[^\n]*this\.tables\.get\(this\.selectedTable\)[^\n]*t\.banlist", ui)
assert 'limit(id,banlist=this.deckBanlist()){' in ui
assert 'Banlist: ${esc(bl||"off")}' in ui and 'Banlist: ${esc(r.banlist' not in ui
# The pool is paged and a tap patches the page.
body = ui[ui.index(' renderDeck(){'):ui.index(' deckProblems(deck){')]
assert "this.paged('deckpool',st.poolIds)" in body and '${pg.bar}' in body
assert 'part.push(id);this.deckPatch(id)}' in ui and 'part.splice(i,1);this.deckPatch(id)}' in ui
patch = body[body.index(' deckPatch(id){'):]
assert 'innerHTML=this.shell' not in patch and 'renderDeck()' in patch.split('\n')[1], 'only a missing page is redrawn'
assert "this.root.querySelector('.g-deck-page')&&this.page==='deck')this.renderDeck()" in ui, 'page buttons work on the deck page'
print('Gauntlet Free-run banlist and deck builder paging OK')

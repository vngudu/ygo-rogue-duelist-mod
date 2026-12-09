"""Card play data from the player's own duels (card_play.py, 2026-11-29): winning decks, closers and winning hands raise
a card's power, dead draws, late bricks and Gauntlet retires lower it, never by more than 15 points; the deck score and
the speed decks use the moved power."""
import sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import storage
storage.ROOT = Path(tempfile.mkdtemp())
import card_play as C
import gauntlet as G

POT, OX = 55144522, 5053103
base_pot, base_ox = G.power(POT), G.power(OX)
assert C.delta(POT) == 0 and C.load()['duels'] == 0
# Nothing changes until a card has duels; neutral counts change nothing either.
assert C.play_score({}) == 0.5
win = dict(deck=[POT, OX], won=True, lost=False, draws=[POT], dead=[], closers=[POT], hand=[], bricks=[])
lose = dict(deck=[OX], won=False, lost=True, draws=[OX, OX], dead=[OX, OX], closers=[], hand=[], bricks=[OX])
for _ in range(40):
    C.record(dict(turns=10, sides=[win, lose]))
assert C.load()['duels'] == 40
assert C.load()['cards'][str(POT)]['closers'] == 40 and C.load()['cards'][str(OX)]['bricks'] == 40
assert 0 < C.delta(POT) <= 15, C.delta(POT)
assert C.delta(OX) < 0, C.delta(OX)
assert G.power(POT) == min(100, base_pot + C.delta(POT)) and G.power(OX) == max(0, base_ox + C.delta(OX))
# Often retired in the Gauntlet: fewer points.
before = C.delta(POT)
C.note('retired', [POT] * 30)
assert C.delta(POT) < before
assert -15 <= C.delta(POT) <= 15 and -15 <= C.delta(OX) <= 15
# Saved, reloaded, and through the backend command.
C._cache = None
assert C.load()['duels'] == 40
assert C.dispatch('record', dict(sides=[win, lose]))['result'] == 41
print('card play ok')

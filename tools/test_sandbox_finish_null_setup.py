"""Locals Gauntlet, Table One and Draft Night duels run as sandboxes without a setup (sandbox.setup is null). After the
v0.2.62 merge, finishSandbox read sandbox.setup.modDuel before the Gauntlet's own branch, which threw at 0 LP and left
the won duel frozen on screen (user, 2026-12-15, Android and Steam Deck). Every setup read before that branch must be
null-safe."""
import re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
src = (ROOT / 'android/web/mobile.js').read_text(encoding='utf8')
body = src[src.index('async function finishSandbox('):]
body = body[:body.index('\n// ---- Locals Gauntlet')]
before = body[:body.index('if(sandbox.gauntlet){await finishGauntletDuel(winner);return}')]
bad = re.findall(r'sandbox\.setup\.(?!destiny\.record)\w+', before)
# sandbox.setup.X is only safe inside an `if(sandbox.setup?.X)` that already checked it
unsafe = [m for m in bad if f'sandbox.setup?.{m.split(".")[-1]}' not in before]
assert not unsafe, unsafe
assert 'sandbox.setup?.modDuel' in before and 'sandbox.setup?.destiny' in before
print('PASS: finishSandbox reads the setup null-safely before the Gauntlet branch')

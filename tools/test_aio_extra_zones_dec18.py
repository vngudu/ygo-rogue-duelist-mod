"""The All-in-One mod (tKwNw/Rogue-Duelist-All-In-One 2.1.5) wraps DuelEngine.start and adds Extra Monster Zones
(EMZONE | FSX_MMZONE) to every duel started without explicit teams (args[10]) unless it is PvP. Locals Gauntlet, Table
One, Draft Night and Duel Puzzles pick their own rules (Master Rule 1-3, GOAT, Speed, Rush), so they pass their two Decks
as explicit teams, which All-in-One leaves alone (user, 2026-12-18: "I saw extra Monster zones in gauntlet, when they
shouldnt exist"). A plain Free Duel (no rules of its own) stays All-in-One's.

The check mirrors All-in-One's condition: (args[10] || pvp) && (args[11] === 2 || team || !(this instanceof TagDuel)).
"""
import re
from pathlib import Path

WEB = Path(__file__).resolve().parents[1] / 'android' / 'web'
text = (WEB / 'mobile.js').read_text(encoding='utf8')
fails = []
ok = lambda cond, msg: None if cond else fails.append(msg)

gauntlet = text[text.index('async function startGauntletDuel('):]
gauntlet = gauntlet[:gauntlet.index('engine.replayRecord=null;')]
call = re.search(r'snapshot=engine\.start\((.*?)\);\n', gauntlet)
ok(call and '[[{main:main[0],extra:decks[0].extra}],[{main:main[1],extra:decks[1].extra}]],rules' in call.group(1),
   'startGauntletDuel passes the two Decks as explicit teams before its rules')

sandbox = text[text.index('async function startSandbox('):]
sandbox = sandbox[:sandbox.index('\n}\n')]
ok('setup.rules?[[{main:main[0],extra:setup.decks[0].extra}],[{main:main[1],extra:setup.decks[1].extra}]]:null,setup.rules||null'
   in sandbox, 'startSandbox passes explicit teams when the duel has its own rules, none for a plain Free Duel')

# The engine builds the same teams by default, so explicit teams change nothing without the mod.
engine = (WEB / 'engine.js').read_text(encoding='utf8')
ok('tagTeams||[[{main:deck,extra}],[{main:enemy,extra:enemyExtra}]]' in engine,
   'engine.start builds the same default teams it is now given')

print('\n'.join(fails) or 'ok')
raise SystemExit(1 if fails else 0)

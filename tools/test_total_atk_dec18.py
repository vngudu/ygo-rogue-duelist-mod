"""Total ATK display (user, 2026-12-18: "Total ATK mechanics should be copied" from the All-in-One mod; written anew,
total-atk.js). Checks the wiring, the engine's read-only Lua probe, the sums on a mock field (Node), and that every
label is translated. All-in-One's own display stays off while ours is installed (it skips when its symbol is set)."""
import json, shutil, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'android' / 'web'
fails = []
ok = lambda cond, msg: None if cond else fails.append(msg)

mobile = (WEB / 'mobile.js').read_text(encoding='utf8')
engine = (WEB / 'engine.js').read_text(encoding='utf8')
module = (WEB / 'total-atk.js').read_text(encoding='utf8')
ok("import {installTotalAtk} from './total-atk.js" in mobile, 'mobile.js imports total-atk.js')
ok("\ninstallTotalAtk({engine:()=>screen==='duel'?engine:null});" in mobile, 'installed once at top level')
ok("Symbol.for('rd.total-atk.v1')] = true" in module, "All-in-One's own display is switched off")
probe = engine[engine.index('const attacksLeftProbe='):]
probe = probe[:probe.index('`;') + 2]
for needle in ('GetAttackAnnouncedCount', 'EFFECT_EXTRA_ATTACK', 'IsAttackPos', 'IsFaceup', 'pcall', 'Debug.Message("[attacks-left]"'):
  ok(needle in probe, f'probe uses {needle}')
for changer in ('Duel.SetLP', 'Duel.Destroy', 'RegisterEffect', 'Duel.SendtoGrave', 'Duel.ChangePosition'):
  ok(changer not in probe, f'probe never changes the duel ({changer})')
ok(' attacksLeft(){' in engine and "'shadow-attacks-left.lua'" in engine, 'engine.attacksLeft runs the probe')

node = shutil.which('node')
if node:
  script = r"""
const {totals}=await import(process.argv[1]);
const zone=(z,atk,cls='')=>({dataset:{zone:z},classList:{contains:c=>cls.split(' ').includes(c)},querySelector:()=>atk==null?null:{dataset:{value:String(atk)}}});
const field={querySelectorAll:()=>[zone('0,4,0',1000),zone('0,4,1',2000),zone('0,4,2',500,'defense'),zone('0,4,3',null),zone('0,4,5',3000),zone('1,4,0',2500),zone('1,4,1',800),zone('0,5,0',9999)]};
const engine={player:0,phase:0x8,pending:{type:10,player:0,attacks:[{location:4,sequence:1},{location:4,sequence:5}]},attacksLeft:()=>[[1,2,null,null,null,1],[1,1]]};
const a=totals(field,engine);
const b=totals(field,{player:0,phase:0x200,pending:null,attacksLeft:()=>null});
const c=totals(field,null);
console.log(JSON.stringify({a,b,c}));
"""
  stub = ROOT / 'temp' / 'total-atk-stub'
  stub.mkdir(parents=True, exist_ok=True)
  (stub / 'i18n.js').write_text('export const t=s=>s;\n', encoding='utf8')
  (stub / 'total-atk.js').write_text(module.replace("globalThis[Symbol", "globalThis.document??=null;globalThis[Symbol"), encoding='utf8')
  out = subprocess.run([node, '--input-type=module', '-e', script, (stub / 'total-atk.js').as_uri()], capture_output=True, text=True)
  ok(out.returncode == 0, 'node run: ' + out.stderr[-400:])
  if out.returncode == 0:
    r = json.loads(out.stdout)
    # Battle prompt: zone 0 not offered (0 left), zone 1 offered with 2 left, zone 5 offered with 1; defense and face-down skipped.
    ok(r['a'] == {'total': [6000, 3300], 'left': [2000 * 2 + 3000, 3300]}, f"battle prompt sums {r['a']}")
    ok(r['b'] == {'total': [6000, 3300], 'left': [0, 3300]}, f"after the Battle Phase {r['b']}")
    ok(r['c'] == {'total': [6000, 3300], 'left': [6000, 3300]}, f"no engine: one attack each {r['c']}")
  shutil.rmtree(stub, ignore_errors=True)

labels = ['TOTAL', 'LEFT', 'Total ATK of your monsters', "Total ATK of your opponent's monsters", 'Tap to show the total ATK of both sides']
for lang in ('de', 'es', 'fr', 'it', 'pt', 'ja', 'ko', 'zh', 'zh-tw', 'ar', 'tr'):
  ui = json.loads((ROOT / 'data' / 'i18n' / 'ui' / f'{lang}.json').read_text(encoding='utf8'))
  for label in labels:
    ok(ui.get(label), f'{lang}: {label}')
for label in labels[:4]:
  ok(f"tr({label!r})" in module or f'tr("{label}")' in module, f'module translates {label}')

if fails:
  raise SystemExit('FAIL\n' + '\n'.join(fails))
print('ok')

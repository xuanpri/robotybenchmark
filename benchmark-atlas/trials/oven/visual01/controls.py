from solver import Policy
from pathlib import Path
import base64,json
enc=lambda f:base64.b64encode(Path(f).read_bytes()).decode()
ref=enc('../gold3/gold.png')
raw=json.loads(Path('results.json').read_text())
wins={(x['l'],x['seed']):x['wins'] for x in json.loads(Path('../gold3/checks.json').read_text())['worlds']}
out=[]
for r in raw:
 if r['v']!='limited':continue
 p=Path('runs')/r['id']
 for mode in ['single','ends','repeat','reversed','replace-hidden']:
  policy=Policy(ref)
  for a in r['steps']:
   t=a['t']
   if mode=='single' and t in [1,2]:continue
   if mode=='ends' and t in [1,2]:continue
   f=t
   if t<=3:
    if mode=='repeat':f=0
    if mode=='reversed':f=3-t
   elif mode=='replace-hidden':f=0
   d=policy.act(enc('calibration/0-limited/0.png' if mode=='single' and t==0 else p/f'{f}.png'),t,a['legal'],a['previous'],3)
   if mode=='replace-hidden':assert d['action']==a['action'] and d['predictedGold']==a['predictedGold']
   if t==5:
    k=int(d['action'][-1])
    estimate=d['predictedGold'][k]
    if mode!='replace-hidden':break
  # Limited does not update after t=3. Score the implied plan against enumerated wins.
  t=max(6,int(__import__('math').ceil(estimate-3-.5)))
  out.append(dict(id=r['id'],mode=mode,choice=k,departure=t if t<=29 else None,success=f'{k}@{t}' in wins[r['l'],r['s']]))
for m in ['single','ends','repeat','reversed','replace-hidden']:
 print(m,[sum(x['success'] for x in out if x['mode']==m and x['id'].startswith(l)) for l in ['1','2']])
Path('controls.json').write_text(json.dumps(out,indent=2))

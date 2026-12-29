"""Fourfold drive from 2s to first recontact, then a latch until normal time catches up."""
def patch(src):
 return src.replace('    impulse = False','    impulse = False\n    contact = None').replace('            hits.append([t, i, j])','''            if p and impulse and 0 in (i,j) and contact is None:
                contact=t
                if 2<t<=6:
                    captures[3]=x[:]
                    if n==2 or t>5:captures[5]=x[:]
            wall=t if not p or t<=2 or (contact is not None and t>contact and t>=(6 if n==2 else contact)) else (5+(t-contact)/(6-contact)) if contact is not None and t>contact else 2+(t-2)/4
            hits.append([wall, i, j])''').replace('positions=list(captures.values())','contact=contact, positions=[captures[k] for k in sorted(captures)]')
def flight_for_rig(a,p):
 return model(a,p)
from pathlib import Path
env={}
exec(patch((Path(__file__).resolve().parents[2]/'phaseC/physics.py').read_text()),env)
model=env['flight']
if __name__=='__main__':
 from common import *
 import make
 make.flight=model
 orig=make.observe
 make.observe=lambda s,a,p,j,lead=0:model(a,p)['positions'][j]
 def good(q):
  return q and q['contact'] and 1.15<q['hits'][0][0]<1.6 and q['contact']<=5.95 and abs(q['positions'][2][0]-q['positions'][1][0])>.03 and (q['positions'][3][0]-q['positions'][2][0])*(q['positions'][2][0]-q['positions'][1][0])<0
 old=make.billiard
 env0={};exec((R/"phaseC/physics.py").read_text(),env0)
 def generate(w,t,rng,trial):
  if len(w["a"])>2 and t==5 and w["contacts"]["contact"]<5:
   make.flight=env0["flight"]
   try:result=old(w,t,rng,trial)
   finally:make.flight=model
  else:result=old(w,t,rng,trial)
  if result and good(model(result[0],1)):return result
 make.billiard=generate
 base=read('worlds/50.json')
 cross=read('phaseD/worlds/50.json')
 for g,ws in base.items():
  if g[-1]=='0':continue
  for w in ws:
   q=model(w['a'],1);assert good(q)
   w.update(contacts=q,frames=q['positions'])
  for j,w in enumerate(cross[g]):
   q=model(w['a'],1)
   if good(q) and max(abs(a-b) for a,b in zip(q['positions'][j],ws[w['source']]['frames'][j]))<1e-8:
    w.update(contacts=q,frames=q['positions'])
   else:
    print('rebuild',g,j,flush=True)
    z=make.make(50,g,ws,j);assert z
    cross[g][j]=z
 for key,ws in [('base',base),('cross',cross)]:
  (V/key/'50/worlds.json').write_text(json.dumps(ws))

"""First passing original visual gates only. No policy fields used in selection."""
from audit import *
from scoreutil import *
import shutil
def choose(write=False):
 changes={}
 for f in sorted((D/'candidates').glob('??.json')):
  sid=f.stem;s=int(sid);w=read(D/'initial/worlds'/f.name);orig=read('worlds/'+f.name)
  mm=load('d26try',s)
  if not mm:continue
  stats={x['id']:x for x in mm};seen=set()
  for g,ws in read(f).items():
   for q in ws:
    ix=q['index'];k=ix%5
    if ix==0 or (g,k) in seen:continue
    ident=f'{sid}-{g}-{ix}';m=stats[ident]
    if m['marks']:continue
    d=[diff(img(f'frames/{sid}/{g}/{q["source"]}/{j}.png'),img(f'phaseA/d26try/frames/{sid}/{g}/{ix}/{j}.png')) for j in range(5)]
    if d[k] or max(d[:4])<16:continue
    seen.add((g,k));w[g][k]=dict(q,index=k);changes[f'{sid}-{g}-{k}']=ix
   for k in {q['index']%5 for q in ws if q['index']}:
    if (g,k) not in seen:print('unresolved',sid,g,k)
  if write:
   save(D/'worlds'/f.name,w)
   for sub in ['predictions','extended']:
    p=D/sub/f.name
    if p.exists():
     (D/'initial'/sub).mkdir(exist_ok=True)
     shutil.move(p,D/'initial'/sub/f.name)
 print(len(changes))
 if write:save(D/'choices.json',changes)
if __name__=='__main__':choose('--apply' in sys.argv)

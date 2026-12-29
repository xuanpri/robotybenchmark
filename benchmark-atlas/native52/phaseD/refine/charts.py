"""Uniform synthetic parameter grid, independent of questions or labels."""
from pathlib import Path
import numpy as np,json,sys
folder=Path(__file__).resolve().parent/'charts'
def design(name):
 s,n=int(name[:2]),int(name[2]);mode=name[3:]
 bank=np.load(f'phaseC/banks/{name[:3]}.npz')
 ids=[]
 for k,(i,kind,*_) in enumerate(bank['slots']):
  if kind!='u':continue
  a=bank[f'idx{k}'];ids.append(a[::max(1,len(a)//3800)])
 if s==48:
  aux=np.load(f'phaseC/aux/{name[:3]}.npz')
  ids=[aux[f'idx{k}'] for k in range(n)]
 idx=np.unique(np.concatenate(ids))
 l,r,step={3:(-.44,.78,.0005),9:(-.44,.78,.0004),12:(-.85,.55,.0005),14:(-.44,.78,.0004),29:(-.8,.5,.0005),35:(-.44,.76,.0004),40:(-.44,.78,.0005),44:(-.82,.78,.0005),45:(-.44,.78,.0005),48:(-.28,.79,.0004),52:(-.22,.78,.0005)}[s]
 grid=np.linspace(l,r,round((r-l)/step)+1)
 q=[]
 for x in grid:
  h=.75 if s==35 and mode=='far' else .25 if s==35 else .5
  v=x
  if s==48:v=.05;h=.5+1.8*(v-x)
  q.append([[v]*n,[h]*n,int(mode=='pulse'),2 if s==44 and mode=='pulse' else 1 if mode=='pulse' else 0])
 (folder/(name+'.json')).write_text(json.dumps(dict(idx=idx.tolist(),q=q,bounds=[l,r])))
for name in sys.argv[1:]:design(name)

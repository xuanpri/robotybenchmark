"""Independent synthetic sweeps. No task frames, labels, or scene metadata from a test episode."""
import numpy as np,json,sys,os
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
base=Path('fine');base.mkdir(exist_ok=True)
def setup(s,n):
 name=f'{s:02}{n}'
 z=np.load('banks/'+name+'.npz')
 ids=[]
 for k,(i,kind,*_) in enumerate(z['slots']):
  if kind=='h':continue
  a=z[f'idx{k}']
  if len(a)>3600:a=a[np.linspace(0,len(a)-1,3600).astype(int)]
  ids.append(a)
 union=np.unique(np.concatenate(ids))
 start,end,step=({1:(0,.41,.00025),11:(0,.86,.001),12:(-.8,.5,.001),15:(-.8,.5,.001),33:(-.8,.5,.0005),42:(-.88,.78,.001),43:(-.88,.78,.001),24:(-.36,.72,.0005),28:(-.4,.72,.0005)}).get(s,(-.44,.76,.001))
 config=dict(s=s,n=n,start=start,end=end,count=round((end-start)/step),idx=union.tolist())
 (base/(name+'.json')).write_text(json.dumps(config))
def compile(name):
 par=json.loads((base/(name+'.json')).read_text());idx=np.array(par['idx']);d={}
 for part in [0,1] if par['s']==1 else [0]:
  f=base/f'{name}-{part}.bin'
  pic=np.memmap(f,dtype=np.uint8,mode='r',shape=(par['count']+1,len(idx),3))
  d[f'f{part}']=np.array(pic)
 d.update(pixels=idx,bounds=[par['start'],par['end']])
 target=Path('aux',name+'.npz')
 np.savez_compressed(target.with_suffix('.tmp.npz'),**d)
 target.with_suffix('.tmp.npz').replace(target)
if __name__=='__main__':
 for s in sys.argv[1:]:
  if len(s)==3:compile(s)
  else:
   for n in (2,3):setup(int(s),n)

"""Outlier-resistant RGB motion fit for the forklift approach."""
from holdout import *
from design import predict
from itertools import combinations
import numpy as np
def adjust(q):
 for i,(a,row) in enumerate(zip(q['fit'],q['observed'])):
  x=np.array([0,2.45,.15,2.95] if q['event'] and i==0 else [0,1,2,3])
  y=np.array(row)
  v,b=np.polyfit(x,y,1)
  if max(abs(y-v*x-b))<.004:continue
  fits=[]
  for subset in combinations(range(4),3):
   u=list(subset);v,b=np.polyfit(x[u],y[u],1)
   if .057<v<.091:fits.append((max(abs(y[u]-v*x[u]-b)),v,b))
  if not fits:continue
  loss,v,b=min(fits)
  if loss<.0009:a[:2]=[(.5-b)/v,v]
 q['answer']=predict(7,q['fit'],q['event'],params['07'],[q['start'],q['pick']])
if __name__=='__main__':
 f=H/'07-limited.json';raw=H/'07-first-pass.json'
 if not raw.exists():raw.write_bytes(f.read_bytes())
 db=read(raw)
 for q in db.values():adjust(q)
 f.write_text(json.dumps(db))

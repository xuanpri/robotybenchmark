"""Audit actual delivered pixels. Keep each matched world out of training together."""
from pathlib import Path
import sys,os,json,csv,hashlib,itertools,ast
import cv2,numpy as np
from multiprocessing import Pool
here=Path(__file__).resolve().parent
os.chdir(here.parent)
cv2.setNumThreads(1)
def rows(p):
 with open(p,encoding='utf-8-sig') as f:return list(csv.DictReader(f))
def save(path,rr):
 with (here/path).open('w',encoding='utf-8-sig',newline='') as f:
  wr=csv.DictWriter(f,fieldnames=rr[0]);wr.writeheader();wr.writerows(rr)
def idx(file):return {(r['pool'],r['id']):r for r in rows('phaseE1/'+file)}
align=idx('alignment.csv');scores=idx('scores.csv')
def root(pool,uid,eye):
 if eye=='limited':return Path('phaseE1')/scores[pool,uid]['folder']
 return Path('frames' if pool=='base' else 'phaseA/d26/frames')/uid.replace('-','/')
def load(pool,uid,eye):
 a=[]
 for j,h in enumerate(ast.literal_eval(align[pool,uid][eye])):
  b=(root(pool,uid,eye)/f'{j}.png').read_bytes()
  assert hashlib.sha256(b).hexdigest()==h
  if j<4:a.append(cv2.imdecode(np.frombuffer(b,np.uint8),1))
 assert len(a)==4 and a[0].shape==(320,512,3)
 return a
def delta(a,b):
 d=cv2.absdiff(a,b);return cv2.max(cv2.max(d[:,:,0],d[:,:,1]),d[:,:,2])
def features(a):
 # Pairwise frame distances, normalized within a clip. No scene geometry or labels.
 x=[]
 for i,j in itertools.combinations(range(4),2):
  d=delta(a[i],a[j]);x.append([np.count_nonzero(d>10),cv2.sumElems(d)[0]])
 x=np.array(x);return (x/np.maximum(1,x.max(0))).ravel(),x[:,0].astype(int).tolist()
def audit(s):
 out=[];pairs=[]
 for n in (2,3):
  for eye in ['full','limited']:
   d={}
   for pool,size in [('base',9),('cross',5)]:
    for i in range(size):
     a,b=[f'{s:02}-N{n}D1P{p}-{i}' for p in [0,1]]
     aa,bb=[load(pool,u,eye) for u in (a,b)]
     for p,u,v in [(0,a,aa),(1,b,bb)]:d[pool,i,p]=(*features(v),u)
     if pool=='base':
      ds=[int(np.count_nonzero(delta(x,y)>10)) for x,y in zip(aa,bb)]
      pairs.append(dict(id=b,eye=eye,delta=ds,visible=int(max(ds)>=16),initial=int(ds[0]>=16),times=[t for t,v in enumerate(ds) if v>=16]))
   for (pool,i,p),(x,m,u) in d.items():
    # Nearest temporal shape, P0/P1 tie counts as unknown. Never use another N of same world.
    costs=[min(np.linalg.norm(x-d['base',k,label][0]) for k in range(9) if pool!='base' or i!=k) for label in (0,1)]
    pred=int(np.argmin(costs)) if abs(costs[0]-costs[1])>1e-10 else -1
    out.append(dict(pool=pool,id=u,eye=eye,p=p,predicted=pred,correct=int(pred==p),distances_01_02_03_12_13_23=m,score0=costs[0],score1=costs[1]))
 return out,pairs
if __name__=='__main__':
 with Pool(8) as workers:r=workers.map(audit,range(1,53))
 out,pairs=[sum(z,[]) for z in zip(*r)]
 assert len(out)==5824 and len(pairs)==1872
 save('pixels.csv',pairs);save('temporal.csv',out)
 for eye in ['full','limited']:
  print(eye,sum(x['visible'] for x in pairs if x['eye']==eye),sum(x['initial'] for x in pairs if x['eye']==eye))

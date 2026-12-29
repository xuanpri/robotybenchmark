from holdout import *
import cv2,numpy as np,base64,itertools
from refine import axis
from design import predict
from collections import defaultdict
root=H/'precision';root.mkdir(exist_ok=True)
def fit(sid,eye):
 s=int(sid);dest=H/(sid+'-'+eye+'.json')
 initial=H/(sid+'-'+eye+'-raw.json')
 if not initial.exists():initial.write_bytes(dest.read_bytes())
 db=read(initial);tasks=defaultdict(list)
 for uid,q in db.items():
  p=q['event'];a=q['fit'];y=np.array(q['observed']);x=axis(s,p)[:y.shape[1]]
  for j,t in enumerate(x):
   if s==32:
    if not any(abs(np.sin(z[2]*6+.62*(u+1)))<.09 for z in a for u in range(6,17)):continue
    if j>=4:continue
   if s==35 and np.max(y)<.466:continue
   if s==46 and max(abs(y[i]-.78-z[1]*(x-z[0])).max() for i,z in enumerate(a))<.003:continue
   if s==52 and max(abs(y[i]-.78-z[1]*(x-z[0])).max() for i,z in enumerate(a))<.003:continue
   tasks[f'{sid}-{len(a)}-{j}-{eye}'].append(uid)
 for name,ids in tasks.items():
  j=int(name.split('-')[2]);path=root/name
  if sys.argv[1]=='export':
   inputs=[]
   for uid in ids:
    q=db[uid];_,g,i=uid.split('-');a=q['fit'];p=q['event']
    im=cv2.imread(str(H/'base'/sid/eye/g/i/f'{j}.png'))[:,:,::-1]
    y=np.array(q['observed']);x=axis(s,p)[:y.shape[1]]
    start=y[:,j].copy()
    if s==46:start=np.array([.78+z[1]*(x[j]-z[0]) for z in a])
    if s==32:start[:]=(x[j]-a[0][0])/12
    alternatives=[]
    for row in y:
     alt=[]
     for l,k in itertools.combinations(range(len(x)),2):
      v=(row[l]-row[k])/(x[l]-x[k])
      if .037<v<.076:alt.append(row[l]+v*(x[j]-x[l]))
     alternatives.append(alt)
    inputs.append(dict(pixels=base64.b64encode(im.tobytes()).decode(),start=start.tolist(),h=[z[2] for z in a],p=p,eye=eye,alt=alternatives))
   path.with_suffix('.input').write_text(json.dumps(inputs))
  else:
   for uid,v in zip(ids,read(path.with_suffix('.wide')),strict=True):
    q=db[uid];q.setdefault('rgb',{})[j]=v
 if sys.argv[1]=='export':return
 for uid,q in db.items():
  if 'rgb' not in q:continue
  a=q['fit'];p=q['event'];f=list(q['rgb'].values())
  x=axis(s,p)[:len(f)]
  if s==32:
   for i,z in enumerate(a):
    wt=np.cos(x*.62+z[2]*6)**2
    z[2]=float(np.average([v['h'][i] for v in f],weights=wt))
  else:
   for i,z in enumerate(a):
    y=np.array([v['x'][i] for v in f])
    v,b=np.polyfit(x,y,1)
    if s==46 and max(abs(y-v*x-b))>.0015:
     # At both ends a partially tilted domino can project to the same silhouette.
     mid=y[2]-y[1]
     if .05<=mid<=.073 and max(abs(y-y[1]-mid*(x-1)))<.009:v,b=mid,y[1]-mid
     else:continue
    if .038<v<.076 and max(abs(y-v*x-b))<(.009 if s==46 else .003):z[:2]=[(.78-b)/v,v]
  opt=valid(s,a,p)
  if opt:q['start'],q['pick']=opt[0]
  q['answer']=predict(s,a,p,params[sid],[q['start'],q['pick']])
 dest.write_text(json.dumps(db))
for key in sys.argv[2:] or ['32-full','32-limited','35-full','46-limited','52-limited']:fit(*key.split('-'))

from holdout import *
import cv2,base64,numpy as np
from collections import defaultdict
from design import predict
root=H/'optical';root.mkdir(exist_ok=True)
def fit(sid):
 dest=H/(sid+'-limited.json')
 initial=H/(sid+'-coarse.json')
 if not initial.exists():initial.write_bytes(dest.read_bytes())
 records=read(initial);groups=defaultdict(list)
 for uid,r in records.items():
  for j in range(4):groups[f"{sid}-{r['n']}-{j}"].append(uid)
 for name,ids in groups.items():
  j=int(name[-1]);path=root/name
  if sys.argv[1]=='export':
   queries=[]
   for uid in ids:
    r=records[uid];_,g,i=uid.split('-')
    rgb=cv2.imread(str(H/'base'/sid/'limited'/g/i/f'{j}.png'))[:,:,::-1]
    queries.append(dict(pixels=base64.b64encode(rgb.tobytes()).decode(),start=[v[j] for v in r['observed']],h=[v[2] for v in r['fit']],p=r['mode']))
   path.with_suffix('.input').write_text(json.dumps(queries))
  else:
   for uid,v in zip(ids,read(path.with_suffix('.out')),strict=True):
    r=records[uid];r.setdefault('residual',[]).append([v['initial'],v['loss']])
    for i,x in enumerate(v['x']):r['observed'][i][j]=x
 if sys.argv[1]=='export':return
 for uid,r in records.items():
  if sid=='28':
   from shade import estimate
   _,g,i=uid.split('-')
   rgb=np.stack([cv2.imread(str(H/'base'/sid/'limited'/g/i/f'{j}.png')).reshape(-1,3) for j in range(4)])
   for state,h in zip(r['fit'],estimate(r['n'],rgb)):state[2]=h
  t=([0,2.45,.15,2.95] if sid=='52' else [0,3.15,.1,3.35]) if r['mode'] else [0,1,2,3]
  for i,y in enumerate(r['observed']):
   v,m=np.polyfit(t,y,1)
   if .039<=v<=.067:r['fit'][i][:2]=[(.78-m)/v,v]
  if sid=='28':
   v=valid(28,r['fit'],r['event'])
   if v:r['start'],r['pick']=v[0]
  q=predict(int(sid),r['fit'],r['event'],params[sid],[r['start'],r['pick']])
  r['answer']=q
 dest.write_text(json.dumps(records))
for sid in sys.argv[2:] or ['20','28','52']:fit(sid)

import os,sys,json,csv
os.environ['OPENBLAS_NUM_THREADS']='1'
sys.path.insert(0,'phaseC')
import cv2,numpy as np
from vision import predict
from pathlib import Path
cv2.setNumThreads(1)
jobs=json.load(open('jobs.json'))['jobs']
for s in sys.argv[1:]:
 rs={}
 for j in jobs:
  if j['scene']!=s:continue
  f=np.stack([cv2.imread(p) for p in j['images']]).reshape(5,-1,3)
  x=predict('\n'.join(j['prompt']),f)
  rs[j['id']]=x
 Path('revision25/'+s+'.json').write_text(json.dumps(dict(results=rs),default=float))
 errors=[]
 for j in jobs:
  if j['scene']!=s:continue
  x=rs[j['id']];t,p=x['start'],x['pick']
  if [t,p] not in j['valid'] or t!=j['valid'][0][0]:errors.append([j['id'][3:],t,p,*j['valid'][0]])
 print(s,len(rs)-len(errors),str(errors[:5]),flush=True)

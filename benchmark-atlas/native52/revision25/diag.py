import json,sys,csv,numpy as np
from pathlib import Path
def read(p):return json.loads(Path(p).read_bytes())
ids=sys.argv[1:] or [x['scene'] for x in csv.DictReader(open('revision25/prior/scenes.csv',encoding='utf-8-sig')) if x['exact']!='36']
for s in ids:
 w=read('worlds/'+s+'.json');d=read('phaseC/predictions/'+s+'.json')['results'];errors=[]
 for key,x in sorted(d.items()):
  _,g,k=key.split('-');v=w[g][int(k)];t,p=x['start'],x['pick']
  if [t,p] in v['valid'] and t==v['valid'][0][0]:continue
  a=np.array(x['fit']);b=np.array(v['a']);z=np.array(x['observed'])-np.array(v['frames']).T
  errors.append((key[4:],[t,p],v['valid'][0],np.round(a[:,0]-b[:,0],3),np.round(z.max(0,initial=0)-z.min(0,initial=0),3),x['mode']!=v['p']))
 print(s,len(errors),*(errors if sys.argv[1:] else errors[:1]))

from semantic import *
from phaseA.check import pixels
import cv2
output=[]
for sid in select(sys.argv[1:]):
 path=V/'base'/sid
 stage=path/('revised-audit' if (path/'revised-audit').exists() else 'audit')
 masks={(q['g'],q['i'],q['j']):q['spans'] for q in json.load(gzip.open(stage/(sid+'.gz')))}
 for g in ['N2D1P1','N3D1P1']:
  for i in range(9):
   u=f'{sid}-{g}-{i}';xyz=[]
   for j in range(4):
    def rgb(k):
     v=u.replace('P1',k);p=path/'full'/v.split('-')[1]/str(i)
     return cv2.imread(str((p if p.exists() else root('base',v,'full'))/f'{j}.png'))
    d=cv2.absdiff(rgb('P0'),rgb('P1')).max(2).ravel()>10
    xyz.append([int(d[np.union1d(pixels(x),pixels(y))].sum()) for x,y in zip(masks[g,i,j],masks[g[:-1]+'0',i,j])])
   output.append(dict(id=u,objects=xyz,weak=[i for i,v in enumerate(zip(*xyz)) if max(v)<16]))
 q=read(V/'results'/sid/'gates.json' if os.getenv('REVISION')=='E3' else V/'gates'/(sid+'.json'))
 weak=[r['weak'] for r in output if r['id'][:2]==sid and r['weak']]
 late=[v[1] for v in q['pairs'] if v[0]=='base' and v[4]=='full' and v[-1][4]<16]
 if weak or late:print(sid,len(weak),weak[:2],late,flush=True)
save(V/'checks'/(sid+'-regions.csv') if len(sys.argv)==2 else V/'regions.csv',output)

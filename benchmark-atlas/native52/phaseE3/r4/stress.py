"""Out-of-sample structural checks on independently drawn nine-seed blocks. No image inference."""
from generate import *
from compare3 import offset
from r3 import maxhit
from collections import Counter
import tempfile,generate
def metrics(d,sid):
 c=Counter();valid_pairs=0;shifts=Counter()
 for g,ws in d.items():
  for kind,j in [('plan',1),('time',0)]:
   coverage=Counter(v for w in ws for v in {x[j] for x in w['valid']})
   c[kind]+=max(coverage.values(),default=0)>=8
  if g.endswith('1'):
   for z,w in zip(d[g[:-1]+'0'],ws):
    if not z['valid'] or not w['valid']:c['empty']+=1
    elif proj(z)&proj(w):c['overlap']+=1
    else:valid_pairs+=1
    if z['valid']:
     t,k=z['valid'][0]
     shifts.update(u-t for u,b in w['valid'] if b==k)
 c['eligible']=valid_pairs
 c['shift']=max(shifts.values(),default=0)
 c['high_shift']=int(c['shift']>(11 if sid=='18' else 14))
 return {k:c[k] for k in ['eligible','empty','overlap','plan','time','shift','high_shift']}
def raw(sid,seed):
 s=int(sid);dev=src('base',sid) if s!=1 else read(V.parent/'oven/base/01/worlds.json')
 d={g:[] for g in dev}
 for i in range(9):
  a,_=sample(s,random.Random(seed*1000000+s*10000+i),dev)
  for g in d:d[g].append(dict(valid=valid(s,a[:int(g[1])],int(g[-1]))))
 return d
def one(sid,seed,stage):
 base=raw(sid,seed)
 if stage=='test':block=read(V/'test/base'/sid/'worlds.json')
 else:
  with tempfile.TemporaryDirectory() as path:
   generate.H=Path(path);build4(sid,seed)
   f=Path(path)/'base'/sid/'worlds.json'
   if not f.exists():return dict(id=sid,seed=seed,stage=stage,filled=0)
   block=read(f)
 return dict(id=sid,seed=seed,stage=stage,filled=1,**{'raw_'+k:v for k,v in metrics(base,sid).items()},**metrics(block,sid))
if __name__=='__main__':
 sid=sys.argv[1];seed=int((V/'test-seed').read_text())
 summary=[one(sid,seed,'test')]+[one(sid,seed+j,'stress') for j in range(1,6)]
 (V/'stress'/(sid+'.json')).write_text(json.dumps(summary))

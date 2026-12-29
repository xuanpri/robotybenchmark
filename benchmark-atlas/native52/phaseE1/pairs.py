"""Apply Phase D visual thresholds and the original pair choices to a new Limited capture."""
from evidence import *
from audit import img,diff
def verify(sid,new):
 records=[];allcases=list(cases(sid))
 def entry(pool,uid,paths,obs):
  if new:
   sub=E/pool;_,g,i=uid.split('-')
   paths=[sub/sid/g/i/f'{j}.png' for j in range(5)]
   obs=sorted([x for x in read(sub/(sid+'.json')) if x['g']==g and x['i']==int(i)],key=lambda x:x['j'])
  assert len(obs)==5 and all(x['j']==j and x['same'] and x['sha']==sha(paths[j].read_bytes()) for j,x in enumerate(obs)),uid
  assert all(min(q['seen'])>=12 and sum(q['seen'])>=32 for q in obs[:4]) and sum(obs[4]['seen'])==0,(uid,[x['seen'] for x in obs])
  return paths
 pics={(pool,uid):entry(pool,uid,paths,obs) for pool,uid,_,paths,obs,_,_ in allcases}
 def compare(pool,uid,ref,k=None):
  v=pics[pool,uid];u=pics['base',ref]
  delta=[diff(img(a),img(b)) for a,b in zip(u,v)]
  assert max(delta[:4])>=16 and v[-1].read_bytes()==u[-1].read_bytes(),(uid,delta)
  if k!=None:assert v[k].read_bytes()==u[k].read_bytes(),uid
  records.append(dict(pool=pool,id=uid,ref=ref,anchor=[0,1,2,3,5][k] if k!=None else '',limited=delta))
 for x in read(D/'pairs.json'):
  if x['scene']!=sid:continue
  assert x['passPixel'] and x['roundBest']<9 and not x['fixed']
  assert len({sha(p[-1].read_bytes()) for (pool,uid),p in pics.items() if x['group'] in uid})==1
  compare('base',*x['pair'])
 for pool,uid,_,_,_,w,_ in allcases:
  if pool=='cross':compare(pool,uid,uid[:-1]+str(w['source']),w['index'])
 assert len(records)==24
 return records
if __name__=='__main__':
 if sys.argv[1:]:
  (E/'approved').mkdir(exist_ok=True)
  for sid in sys.argv[1:]:
   verify(sid,True)
   (E/'approved'/sid).write_text('Same Full hashes, early visibility, hidden frame and anchors verified. E1 solve scored separately.\n')
   print(sid,'aligned')
 else:
  rows=[]
  for i in range(1,53):rows+=verify(f'{i:02}',False)
  table(E/'pairs.csv',rows)

from common import *
from make import alt,T
def world(w,a):
 p=w['p'];valid,logs=enum(a,p)
 return dict(w,a=a,valid=valid,logs=logs,frames=[sample(a,p,t) for t in T],plans=plans(1,len(a)))
def diagnostic(g,ws,j,old):
 rng=random.Random(250000+1000+int(g[1])*100+int(g[-1])*10+j)
 for trial in range(-1,6000):
  i=old['source'] if trial==-1 else (trial+j)%9
  w=ws[i]
  if trial==-1:a=old['a']
  else:
   result=alt(1,w,j,rng,trial)
   if not result:continue
   a=result[0]
  z=world(dict(old,source=i,attempt=trial),a)
  if not z['valid'] or opts(w)&opts(z):continue
  if max(abs(x-y) for x,y in zip(w['frames'][j],z['frames'][j]))>1e-8:continue
  if max(abs(x-y) for u,v in zip(w['frames'][:4],z['frames'][:4]) for x,y in zip(u,v))<.019:continue
  return z
 raise ValueError((g,j))
if __name__=='__main__':
 src=read('worlds/01.json');cross=read('phaseD/worlds/01.json')
 base={g:[world(w,w['a']) for w in ws] for g,ws in src.items()}
 for g,ws in base.items():
  for i,w in enumerate(ws):
   z=base[g[:-1]+'0'][i]
   assert w['valid'] and (not w['p'] or not opts(z)&opts(w)),(g,i,w['valid'],z['valid'])
   if not w['p']:assert w['valid']==src[g][i]['valid']
  assert not common(ws) and pair(ws)
  cross[g]=[diagnostic(g,ws,j,old) for j,old in enumerate(cross[g])]
  print(g,[w['valid'][0] for w in ws],[w['attempt'] for w in cross[g]])
 for pool,ws in [('base',base),('cross',cross)]:
  path=V/pool/'01';path.mkdir(parents=True,exist_ok=True)
  (path/'worlds.json').write_text(json.dumps(ws,ensure_ascii=False))

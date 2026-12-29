"""Standardise otherwise unobservable equipment tolerances, without looking at predictions."""
from factory import *
rootD=D/'controlled'
def configure():
 assert os.getenv('PHASE_D_PROFILE')!='fixed'
 config={}
 for s in [4,5,9,11,13,14,18,19,38,40]:
  sid=f'{s:02}'
  scalar=sorted(range(10,91,5),key=lambda x:abs(x-50))
  settings=[(i/100,)*3 for i in scalar]+sorted(itertools.product([.5,.3,.7,.1,.9],repeat=3),key=lambda r:sum((x-.5)**2 for x in r))
  for h in settings:
   q=fixed(s,h)
   if not q or q[-1]:continue
   base,cross,_=q
   ntest=[]
   for m in '01':
    def earliest(w):
     from engine import plans
     return {(t,plans(s,w['n'])[k-1][0]) for t,k in w['valid'] if t==w['valid'][0][0]}
    ntest.append(sum(not earliest(x)&earliest(y) for x,y in zip(base['N2D1P'+m],base['N3D1P'+m])))
   if min(ntest)<3:continue
   for pool,d in [('worlds',base),('phaseD/worlds',cross)]:
    before=read(Path(pool,f'{sid}.json'))
    for g,ws in d.items():
     for w,v in zip(ws,before[g]):
      if pool=='worlds':
       from engine import run as execute,sample
       w['logs']=[execute(s,w['a'],w['p'],t,w['plans'][k-1],lambda u:sample(s,w['a'],w['p'],u),True) for t,k in w['valid']]
       assert all(w['logs'])
       left,right=[base['N'+m+'D1P0'][w['index']] for m in '23']
       w['changed']=not bool(earliest(left)&earliest(right))
      assert w['frames']==v['frames'] and [z[:2] for z in w['a']]==[z[:2] for z in v['a']]
    sub=rootD/('base' if pool=='worlds' else 'cross');sub.mkdir(parents=True,exist_ok=True)
    save(sub/f'{sid}.json',d)
   print(sid,h,ntest,flush=True)
   config[sid]=h;break
  else:raise RuntimeError(sid)
 save(rootD/'public-equipment.json',config)
 source=read('jobs.json')
 for j in source['jobs']:
  if j['scene'] in config:
   w=read(rootD/'base'/(j['scene']+'.json'))[j['group']][j['world']]
   j['valid']=w['valid']
 save(rootD/'jobs.json',source)
if __name__=='__main__':configure()

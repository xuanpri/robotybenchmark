"""Independent archive, schedule, manifest, paired-image and shortcut checks."""
from common import *
from audit import common
from r3 import maxhit
import gzip,itertools,collections
from design import physics,trajectory
from cycle import cycle
def unpack(p):return json.load(gzip.open(p))
def validate():
 package={eye:read(V/f'jobs-{eye}.json') for eye in ('full','limited')}
 manifests={e:{w['id']:w for w in m['jobs']} for e,m in package.items()}
 source={q['id']:q for q in read('jobs.json')['jobs']}
 db=read(V/'gallery.json')+read(V.parent/'oven/gallery.json')
 assert len(set(x['id'] for x in db))==1872
 for x in db:
  u=x['id'];f=manifests['full'][u];l=manifests['limited'][u]
  assert ['native52/'+i for i in f['images']]==x['images']
  assert f['prompt']==source[u]['prompt']
  assert f['valid']==l['valid']==x['valid']
  assert all(f[k]==l[k]==source[u][k] for k in ('group','chain','round','world','low','high','plans'))
  for e in package:
   for path in manifests[e][u]['images']:assert sha(Path(path).read_bytes())==package[e]['hashes'][path]
 for suffix in ('','-review'):
  h=(R.parent/f'gallery-52{suffix}.html').read_text()
  worlds=json.JSONDecoder().raw_decode(h.split('const worlds=',1)[1])[0]
  for x in db:
   assert all(worlds[x['id']][k]==x[k] for k in ('valid','images','pixels'))
 for sid in ['01']+sites:
  for n in (2,3):
   for event in (0,1):
    ids=[f'{sid}-N{n}D1P{event}-{j}' for j in range(9)]
    ws=[manifests['full'][u] for u in ids]
    assert max(maxhit(ws,j) for j in (0,1))<=7,(sid,n,event)
    assert not common(ws,'plan') and not common(ws,'time'),(sid,n,event)
    if event:
     for u in ids:
      for e,m in manifests.items():
       h=package[e]['hashes']
       assert h[m[u]['images'][0]]==h[m[u.replace('P1','P0')]['images'][0]],(u,e)
 print('52 sites: 208 groups without fixed plan/time, 936 pairs with identical first frames in each view.')
 params=read(V/'params.json')
 reports=[];counter=[]
 for sid in sites:
  s=int(sid);par=params[sid];path=V/'results'/sid
  gate=read(path/'gates.json')
  native=read(f'evidence/{sid}.json')
  assert len(native)==180 and all(x['pose'] and x['restore'] and x['staticOK'] for x in native)
  assert all(x==[True,True] for x in read(f'baseline/{sid}/match.json'))
  assert not gate['fail']
  experimental=read(path/'base.json')
  cues={(x['pool'],x['id']):int(x['detected']) for x in rows(V/'checks'/(sid+'.csv'))}
  changed=0;total=0
  for pool in ['base','cross']:
   d=read(path/(pool+'.json'));orig=src(pool,sid)
   for g,l in d.items():
    for i,w in enumerate(l):
     u=sid+'-'+g+'-'+str(i)
     active=cues[pool,u]
     assert all(w[k]==orig[g][i][k] for k in ('a','frames'))
     assert active==w['p'] and len(w['frames'])==5
     param=par+[w.get('lead',0)] if s==48 else par
     assert physics(s,w['a'],active,param,True)==(w['valid'],w['logs'])
     js=source[u]
     assert all(js['low']<=t<=js['high'] and 1<=k<=len(js['plans']) for t,k in w['valid'])
     total+=(js['high']-js['low']+1)*len(js['plans'])
     if pool=='base' and active:
      control=d[g[:-1]+'0'][i]
      ablated=physics(s,w['a'],0,param)
      assert ablated==control['valid'] and not set(map(tuple,ablated))&opts(w)
      assert control['a']==w['a']
      changed+=1
      counter.append(dict(id=u,observed=active,feedback=w['valid'],removed=ablated,control=control['valid']))
  assert changed==18
  reports.append(dict(id=sid,original_pose_static_restore=len(native),branches=total,causal=changed,diagnostic=20,full=56,limited=56,minimum_area=min(r['minimum'] for r in gate['records']),common_plan=[g for g,w in experimental.items() if common(w,'plan')],common_time=[g for g,w in experimental.items() if common(w,'time')]))
 save(V/'archive.csv',reports);save(V/'ablation.csv',counter)
 print('51 sites',len(counter),'ablations',sum(x['branches'] for x in reports),'branches',min(r['minimum_area'] for r in reports),'min area')
 print('Main manifests: 1872 matched pairs of eyes, 18720 hashes. Both gallery data blocks match.')
 print('common plan groups',sum(len(x['common_plan']) for x in reports),'common time groups',sum(len(x['common_time']) for x in reports))
if __name__=='__main__':validate()

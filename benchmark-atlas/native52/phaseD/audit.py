"""Finite-support no-information policy audit. SHA lookup is an upper bound, not a deployable solver."""
import os,sys,hashlib,itertools,json,csv,runpy,base64
from pathlib import Path
from collections import Counter,defaultdict
import cv2,numpy as np
root=Path(__file__).resolve().parents[1];os.chdir(root);sys.path.insert(0,str(root))
from validate import old_valid,OBS,evaluate
cv2.setNumThreads(1)
D=Path('phaseD')
# Versioned Phase D simulator inputs. Never overwrite the original manifest or renderer.
def read(p):
 path=Path(p)
 if os.getenv('PHASE_D_PROFILE')=='fixed':
  if path.parent==Path('worlds'):alt=D/'controlled/base'/path.name
  elif path.parent==D/'worlds':alt=D/'controlled/cross'/path.name
  elif path==Path('jobs.json'):alt=D/'controlled/jobs.json'
  else:alt=None
  if alt is not None and alt.exists():path=alt
 return json.loads(path.read_bytes())

sha=lambda v:hashlib.sha256(v).hexdigest()
def save(p,d):Path(p).write_text(json.dumps(d,ensure_ascii=False,indent=1))
def table(p,rows):
 with open(p,'w',encoding='utf-8-sig',newline='') as f:
  w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
def opts(j):return set(map(tuple,j['valid']))
def proj(j,kind='all',early=False):
 return {(t,k) if kind=='all' else t if kind=='time' else k if kind=='plan' else j['plans'][k-1][0] for t,k in j['valid'] if not early or t==j['valid'][0][0]}
def common(js,kind='all',early=False):return sorted(set.intersection(*(proj(j,kind,early) for j in js)))
def best(js,key,early=False):
 c=defaultdict(Counter)
 for j in js:c[key(j)].update(proj(j,early=early))
 return sum(max(v.values()) for v in c.values())
def diff(a,b):return int((cv2.absdiff(a,b).max(2)>10).sum())
def img(path):return cv2.imread(str(path))
def pair(js):
 for a,b in itertools.combinations(js,2):
  if opts(a).isdisjoint(opts(b)):return [a,b]
 return []
def audit():
 src=read('jobs.json');js=src['jobs'];hs=src['hashes']
 results=[];contrasts=[];trials=[]
 for s in range(1,53):
  sid=f'{s:02}';ww=read('worlds/'+sid+'.json')
  pred=read('phaseC/predictions/'+sid+'.json')['results']
  for g,ws in ww.items():
   group=[j for j in js if j['scene']==sid and j['group']==g]
   assert len(group)==9 and len({json.dumps(w['a']) for w in ws})==9
   assert len({json.dumps(j['prompt']) for j in group})==1
   for k,(j,w) in enumerate(zip(group,ws)):
    assert [k,k%3+1,k//3+1]==[j['world'],j['chain'],j['round']]
    assert j['valid']==(old_valid(s,w) if s in (27,36) else evaluate(s,w['a'],w['p']))
    assert w['a']==ww[g[:-1]+'0'][k]['a'] and w['a'][:2]==ww['N2'+g[2:]][k]['a']
    j['h']=tuple(hs[p] for p in j['images'])
    x=pred[j['id']];assert (x['start'],x['pick']) in proj(j,early=True)
   ab=pair(group)
   keys=[lambda j:0]+[lambda j,i=i:j['h'][i] for i in range(5)]+[lambda j:tuple(sorted(j['h'])),lambda j:j['h'],lambda j:j['round'],lambda j:j['chain']]
   scores=[best(group,key) for key in keys];exact=[best(group,key,True) for key in keys]
   record=dict(scene=sid,group=g,pair=[j['id'] for j in ab],fixed=common(group),time=common(group,'time'),plan=common(group,'plan'),first=common(group,'first'),scores=scores,exact=exact,choices=[sorted(proj(j,'first')) for j in ab],shared=common(ab,'first') if ab else None)
   if ab:record['delta']=[diff(img(a),img(b)) for a,b in zip(*[j['images'] for j in ab])]
   results.append(record)
   if g.endswith('1'):
    for k,j in enumerate(group):
     other=next(q for q in js if q['id']==j['id'].replace('P1','P0'))
     assert j['prompt']==other['prompt'] and j['plans']==other['plans']
     pixels=[diff(img(a),img(b)) for a,b in zip(j['images'],other['images'])]
     trials.append(dict(scene=sid,group=g,index=k,delta=pixels,changed=int(opts(other)!=opts(j)),earliest=int(proj(other,early=True).isdisjoint(proj(j,early=True))),disjoint=int(opts(other).isdisjoint(opts(j)))))
   if g[1]=='3':
    for k,j in enumerate(group):
     a=next(q for q in js if q['id']==j['id'].replace('N3','N2'))
     left,right=[{(t,r['plans'][p-1][0]) for t,p in proj(r,early=True)} for r in [a,j]]
     contrasts.append(dict(scene=sid,group=g,index=k,early=int(not left&right),first=int(not proj(a,'first')&proj(j,'first')),time=int(not proj(a,'time')&proj(j,'time')),overlap=common([a,j],'first'),left=sorted(left),right=sorted(right)))
 save(D/'base/groups.json',results);table(D/'base/groups.csv',results);table(D/'base/N.csv',contrasts);table(D/'base/P.csv',trials)
 print('groups',len(results),'with pair',sum(bool(x['pair']) for x in results),'fixed time/plan/first',*[sum(bool(x[k]) for x in results) for k in ('time','plan','first')])
 print('lookup perfect counts',np.sum(np.array([x['scores'] for x in results])==9,axis=0))
 print('no pair',[(x['scene'],x['group']) for x in results if not x['pair']])
 print('P effect',Counter(x['scene'] for x in trials if x['changed']),'weak',Counter(x['scene'] for x in trials if max(x['delta'][:4])<64))
 print('N no forced first',sorted({x['scene'] for x in contrasts}-{x['scene'] for x in contrasts if x['first']}))
if __name__=='__main__':audit()

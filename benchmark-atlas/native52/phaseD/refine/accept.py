"""Fail closed. Enforce the existing full earliest-plan rule on both sides of every pair."""
from solve import sites,DIR,R
import os,sys
os.environ['PHASE_D_PROFILE']='fixed'
sys.path.insert(0,str(DIR.parent))
from audit import *
before=read(DIR/'before/challenge.json')
current=read(D/'challenge.json')
assert len(before)==len(current)==1040
assert {x['id'][:2] for x in before if not x['passD']}==set(sites)
jobs={x['id']:x for x in read('jobs.json')['jobs']}
assert len(list(csv.DictReader(open(DIR/'observations.csv',encoding='utf-8-sig'))))==784
dual={x['id']:x for x in read(D/'dual.json')}
pairs={(x['scene'],x['group']):x for x in read(D/'pairs.json')}
changes=[];records=[];summary=[]
for sid in sites:
 base,cross,shuffled=[read(DIR/pool/(sid+'.json')) for pool in ['base','cross','shuffled']]
 assert len({p['key'] for p in [base,cross,shuffled]})==1
 main=[j for j in jobs.values() if j['scene']==sid]
 assert len(main)==36
 for j in main:
  v=base['results'][j['id']]
  assert (v['start'],v['pick']) in proj(j,early=True)
  records.append(dict(scene=sid,pool='base',id=j['id'],start=v['start'],pick=v['pick'],earliest=True))
 shuffled_count=0
 for g in sorted({j['group'] for j in main}):
  items=[j for j in main if j['group']==g]
  x=pairs[sid,g];assert x['passPixel'] and x['roundBest']<9 and not common(items)
  assert [j['id'] for j in pair(items)]==x['pair']
  assert all(j['prompt']==items[0]['prompt'] and j['plans']==items[0]['plans'] for j in items)
  for j in items:
   pred=shuffled['results'][j['id']]
   shuffled_count+=int((pred['start'],pred['pick']) in proj(j,early=True))
   if g.endswith('1'):
    other=jobs[j['id'].replace('P1','P0')]
    assert j['prompt']==other['prompt'] and max(diff(img(a),img(b)) for a,b in zip(j['images'][:4],other['images'][:4]))>=64
  assert {r['anchor'] for r in current if r['id'].startswith(sid+'-'+g+'-')}=={0,1,2,3,5}
 summary.append(dict(scene=sid,base=36,cross=20,shuffled=shuffled_count,policyKey=base['key']))
for old,r in zip(before,current):
 uid=r['id'];sid=uid[:2]
 if sid not in sites:
  assert r==old
  continue
 assert r['policy']=='refined'
 for k in ['id','valid','source','anchor','delta','A','B','same','frozenC']:assert old[k]==r[k],(uid,k)
 q=dual[uid]
 assert q['passPixel'] and q['source']==r['source'] and q['anchor']==r['anchor']
 assert q['same'] and q['hidden'] and max(q['delta'][:4])>=16 and q['delta'][4]==0
 assert r['same'] and max(r['delta'][:4])>=16 and not opts(jobs[r['source']])&opts(r)
 v=read(DIR/'cross'/(sid+'.json'))['results'][uid]
 assert [v['start'],v['pick']]==r['predicted'] and r['predicted'] in r['valid'] and v['start']==min(opts(r))[0]
 assert r['passD'] and r['C']==1 and not r['A'] and not r['B']
 records.append(dict(scene=sid,pool='cross',id=uid,start=v['start'],pick=v['pick'],earliest=True))
 if not old['passD']:changes.append(dict(id=uid,original=r['source'],anchor=r['anchor'],before=old['predicted'],after=r['predicted'],valid=r['valid'],fullDelta=r['delta'],limitedDelta=q['delta']))
assert len(records)==784 and len(changes)==20
table(DIR/'changes.csv',changes);table(DIR/'trials.csv',records);table(DIR/'summary.csv',summary)
print('14 sites, 504 main + 280 counterfactual correct, 20 fixed. Other 760 pair records unchanged.')
print('Shuffled earliest',sum(x['shuffled'] for x in summary),'/ 504')

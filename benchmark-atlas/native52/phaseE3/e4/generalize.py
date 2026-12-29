from scope import sites6
"""Read-only held-out scoring. Include all draws, reporting infeasibility separately."""
from holdout import *
from r3 import maxhit,target
from compare3 import offset
from collections import Counter
import gzip,hashlib
from audit import proj
def run(partial=False):
 summary=[];pairs=[];bygroup=[];details={};names={x['id']:x['name'] for x in rows(V.parent/'sites/scenes.csv')}
 for sid in sites6:
  path=H/'base'/sid
  if partial and not all((H/f'{sid}-{e}.json').exists() for e in ['full','limited']):continue
  data=read(path/'worlds.json')
  results={e:read(H/f'{sid}-{e}.json') for e in ('full','limited')}
  frames=[json.load(gzip.open(path/f'{j}.gz'))['frames'] for j in range(5)]
  index={(f['g'],f['i'],f['j']):f for fs in frames for f in fs};assert len(index)==180
  counts=Counter(dict(eligible=0,overlap=0,unsolved=0,feasible=0,full=0,limited=0,both=0,full_event=0,limited_event=0,full_error=0,limited_error=0,first_diff=0,visibility_fail=0,late_diff=0,plan8=0,time8=0,strict=0))
  displacements=Counter()
  for g,l in data.items():
   m=maxhit(l,1);t=maxhit(l,0)
   late=len({index[g,i,4]['limited'] for i in range(9)})
   counts['late_diff']+=late>1
   counts['plan8']+=m>=8;counts['time8']+=t>=8
   bygroup.append(dict(id=sid,group=g,solvable=sum(bool(w['valid']) for w in l),plan_max=m,time_max=t,late_inputs=late))
   if g.endswith('1'):continue
   for i,w in enumerate(l):
    y=g[:-1]+'1';a,b=w,data[y][i];assert a['a']==b['a'] and a['seed']==b['seed'] and a['a'][:2]==data['N2'+g[2:]][i]['a']
    opts0,opts1=proj(a),proj(b)
    status='unsolved' if not opts0 or not opts1 else 'overlap' if opts0&opts1 else 'eligible'
    counts[status]+=1
    if opts0:
     u,k=a['valid'][0]
     displacements.update(z-u for z,h in opts1 if h==k)
    key=f"{sid}-{g[1]}-{i}";r=dict(id=key,seed=a['seed'],status=status,common=sorted(opts0&opts1))
    first=all(index[g,i,0][e]==index[y,i,0][e] for e in results)
    counts['first_diff']+=not first;r['first_equal']=int(first)
    ok=status=='eligible' and first
    for p,z in enumerate([a,b]):
     group=g[:-1]+str(p);uid=f'{sid}-{group}-{i}'
     assert z['valid']==valid(int(sid),z['a'],p)
     r['P'+str(p)]=z['valid'];counts['feasible']+=bool(z['valid'])
     obs=[index[group,i,j] for j in range(5)]
     vis=all(min(o['seen'])>=12 and sum(o['seen'])>=32 for o in obs[:4]) and not sum(obs[-1]['seen'])
     r['vis'+str(p)]=int(vis);counts['visibility_fail']+=not vis
     ok=ok and vis
     for eye,db in results.items():
      q=db[uid]
      assert q['hashes']==[o[eye] for o in obs]==[sha((path/eye/group/str(i)/f'{j}.png').read_bytes()) for j in range(5)],(sid,uid,eye)
      pick=tuple(q.get('answer') or [None,None]);mode=q.get('event')
      hit=mode==p and pick in proj(z,early=True)
      r[eye+str(p)]=pick;r[eye+str(p)+'_ok']=int(hit);r[eye+str(p)+'_mode']=mode
      counts[eye]+=hit;counts[eye+'_event']+=mode==p;counts[eye+'_error']+='error' in q
      ok=ok and hit
     counts['both']+=r['full'+str(p)+'_ok'] and r['limited'+str(p)+'_ok']
    counts['strict']+=ok;r['strict']=int(ok)
    pairs.append(r);details[key]=r
  summary.append(dict(id=sid,name=names[sid],modified=int(sid in target),**counts,shift=max(displacements.values(),default=0)))
 tot=Counter()
 for r in summary:tot.update({k:v for k,v in r.items() if k not in ('id','name','modified','shift')})
 print(len(summary),tot,flush=True)
 if partial:return
 assert len(summary)==52 and len(pairs)==936 and len(bygroup)==208
 save(H/'summary.csv',summary);save(H/'pairs.csv',pairs);save(H/'groups.csv',bygroup)
 html=(V/'holdout.in').read_text().replace('__ROWS__',json.dumps(summary,ensure_ascii=False)).replace('__PAIRS__',json.dumps(details,ensure_ascii=False)).replace('__TOTAL__',json.dumps(tot))
 (H/'summary.html').write_text(html)
if __name__=='__main__':run('--partial' in sys.argv)

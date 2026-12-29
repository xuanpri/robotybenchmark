from gate import *
from geometry import trace,test
from phaseA.check import pixels
import numpy as np
from itertools import product
pairs=[];details=[];groups=[];counter=[];old=read('worlds/01.json')
def compare(a,b):return int((cv2.absdiff(img(a),img(b)).max(2)>10).sum())
def audit():
 out=read(V/'gates/01.json')
 assert not out['fail'],out['fail']
 pred={eye:read(V/eye/'01.json') for eye in ['full','limited']}
 order=read('phaseD/order.json')['01']
 jobs={j['id']:j for j in read('jobs.json')['jobs'] if j['scene']=='01'}
 base=read(V/'base/01/worlds.json')
 for pool in ['base','cross']:
  path=V/pool/'01'
  rec=[gz(path/f'{j}.gz') for j in range(5)]
  geo={(q['id'],q['j']):q['objects'] for f in rec for q in f['geometry']}
  masks={(x['g'],x['i'],x['j']):x['spans'] for f in rec for x in f['probes']}
  for g,ws in read(path/'worlds.json').items():
   p=int(g[-1]);n=int(g[1])
   if pool=='base':
    assert len({json.dumps(w['a']) for w in ws})==9
    sample_jobs=[jobs['01-'+g+'-'+str(i)] for i in range(9)]
    assert len({tuple(j['prompt']) for j in sample_jobs})==1
    for i,j in enumerate(sample_jobs):
     assert (j['world'],j['chain'],j['round'])==(i,i%3+1,i//3+1)
    for eye in pred:
     js=[dict(w,h=tuple(pred[eye][pool][j['id']]['inputs']),world=i) for i,(w,j) in enumerate(zip(ws,sample_jobs))]
     assert not common(js) and pair(js)
     score=[best(js,lambda j:j['h'][i]) for i in range(5)]
     rnd=best(js,lambda j:order.index(j['world'])//3)
     chain=best(js,lambda j:order.index(j['world'])%3)
     assert rnd<9 and chain<9
     assert not any(common(js,k) for k in ('time','plan','first'))
     keys=[lambda j:0]+[lambda j,i=i:j['h'][i] for i in range(5)]+[lambda j:tuple(sorted(j['h'])),lambda j:j['h'],lambda j:j['world']//3,lambda j:j['world']%3]
     if eye=='limited':assert len({j['h'][4] for j in js})==1
     groups.append(dict(group=g,eye=eye,fixed=best(js,lambda j:0),round=rnd,chain=chain,original=[best(js,k) for k in keys],exact=[best(js,k,True) for k in keys],single=score,unordered=best(js,lambda j:tuple(sorted(j['h']))),sequence=best(js,lambda j:j['h'])))
   for i,w in enumerate(ws):
    u=f'01-{g}-{i}';a=w['a']
    assert enum(a,p)==(w['valid'],w['logs']) and len(w['logs'])>0
    for eye in pred:
     result=pred[eye][pool][u]
     assert result['hit'] and result['mode']==p,(u,eye,result)
     assert result['inputs']==[sha((path/eye/g/str(i)/f'{j}.png').read_bytes()) for j in range(5)]
    tracks=[]
    for k in range(n):
     objs=[geo[u,j][k] for j in range(4)]
     v=np.array(trace(1,objs,k,w)[1])
     assert bool(test(1,v,objs,w,k))==bool(p)
     if not p:assert all(np.diff(v)>0)
     assert max(abs(v[j]-.22*height(w['frames'][j][k],j,p)) for j in range(4))<1e-5
     tracks.append(v.tolist())
    details.append(dict(pool=pool,id=u,p=p,scales=tracks,valid=w['valid'],logs=w['logs'],full=pred['full'][pool][u]['mode'],limited=pred['limited'][pool][u]['mode']))
    if pool!='base':continue
    assert a==old[g][i]['a']
    if not p:
     assert w['valid']==old[g][i]['valid']
     for eye in pred:assert pred[eye][pool][u]['inputs']==[sha((root(pool,u,eye)/f'{j}.png').read_bytes()) for j in range(5)]
     continue
    normal=g[:-1]+'0';z=base[normal][i];ref=u.replace('P1','P0')
    assert all(jobs[u][key]==jobs[ref][key] for key in ('prompt','plans','low','high'))
    assert a==z['a'] and w['frames']==z['frames']
    assert enum(a,1,False)[0]==z['valid']
    assert not opts(w)&opts(z)
    assert not proj(w,'time')&proj(z,'time')
    delta={}
    for eye in pred:
     get=lambda name,j:path/eye/name/str(i)/f'{j}.png'
     assert get(normal,0).read_bytes()==get(g,0).read_bytes()
     delta[eye]=[compare(get(normal,j),get(g,j)) for j in range(5)]
     assert min(delta[eye][1:4])>=16
     if eye=='limited':assert delta[eye][-1]==0
    xd=[]
    for j in range(4):
     d=cv2.absdiff(*[img(path/'full'/h/str(i)/f'{j}.png') for h in (g,normal)]).max(2).ravel()>10
     xd.append([int(d[np.union1d(pixels(x),pixels(y))].sum()) for x,y in zip(masks[g,i,j],masks[normal,i,j])])
    assert all(max(c)>=16 for c in zip(*xd))
    states=[]
    for t in range(6,20):
     b,c=sample(a,0,t),sample(a,1,t)
     assert all(r>s for r,s in zip(b,c))
     states.append([t,b,c])
    for t,k in product(range(6,17),range(1,n+1)):
     row=[u,t,k]
     for mode,world in enumerate([z,w]):
      values=states[t+3-6][mode+1]
      good=.45<=values[k-1]<=.53 and values[k-1]==max(values)
      assert good==([t,k] in world['valid'])
      row.append(int(good))
     assert not all(row[-2:]);counter.append(dict(zip(['id','start','tray','P0','P1'],row)))
    pairs.append(dict(id=u,P0=z['valid'],P1=w['valid'],intersection=[],objects=xd,**delta,delayed=w['valid'][0][0]-z['valid'][0][0],switch=int(w['valid'][0][1]!=z['valid'][0][1]),future=states))
 assert (len(details),len(pairs),len(groups),len(counter))==(56,18,8,495)
 for k,x in [('worlds',details),('decisions',pairs),('shortcuts',groups),('enumeration',counter)]:save(V/(k+'.csv'),x)
 offsets=[]
 for d in range(-10,11):
  picks=[([r['P0'][0][0]+d,r['P0'][0][1]],r['P1']) for r in pairs]
  offsets.append(dict(delay=d,valid=sum(a in b for a,b in picks),earliest=sum(a==b[0] for a,b in picks)))
 save(V/'delay.csv',offsets)
 print('A-E3 passed',len(details),len(pairs),sum(q['switch'] for q in pairs),sorted(set(q['delayed'] for q in pairs)))
if __name__=='__main__':audit()

from make import *
from regress import regression
def verify():
 rows=[];jobs={j['id']:j for j in read('jobs.json')['jobs']}
 for f in sorted((D/'worlds').glob('??.json')):
  sid=f.stem;s=int(sid);count=0
  for g,ws in read(f).items():
   assert len(ws)==5
   for j,w in enumerate(ws):
    a=w['a'];p=w['p'];n=w['n'];lead=w['lead'];base=jobs[f"{sid}-{g}-{w['source']}"]
    assert p==int(g[-1]) and n==int(g[1]) and w['index']==j and w['anchor']==OBS[j]
    assert w['frames']==[observe(s,a,p,k,lead) for k in range(5)]
    if s in (27,36):valid=old_valid(s,w)
    else:
     def get(t):
      if s==48:return [.05+.85*((t+lead)/(tau+lead))**1.65 for tau,v,h in a]
      if s==11:return [max(0,1-(max(tau-t,0)/(tau+lead))**1.45) for tau,v,h in a]
      if s==34:return [(t+lead)/(tau+lead) for tau,v,h in a]
      return sample(s,a,p,t)
     valid=[[t,k] for t in range(6,17) for k,plan in enumerate(plans(s,n),1) if run(s,a,p,t,plan,get)]
    assert valid and valid==w['valid'] and opts(base).isdisjoint(opts(w)),(sid,g,j)
    count+=1
  rows.append(dict(scene=sid,checks=count,regression=regression(sid)))
 assert len(rows)==52
 table(D/'regress.csv',rows)
 print('All 1040 counterfactual success sets verified.')
if __name__=='__main__':verify()

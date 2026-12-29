from explore import *
from audit import best,proj
order=read(D/'order.json')
def rate(sid,params):
 s=int(sid);cases=data(sid)
 vis=[read(V/eye/(sid+'.json')) for eye in ['full','limited']]
 memo={};scores=[]
 def ev(a,param):
  key=str(kin.change(s,a,param))
  if key not in memo:memo[key]=kin.evaluate(s,a,1,param)
  return memo[key]
 for param in params:
  vals={};issues=[];wrong=[];slack=100
  for pool,g,i,w,r in cases:
   uid=f'{sid}-{g}-{i}'
   v=ev(w['a'],param)
   if pool=='base':vals[g,i]=v
   if not v or not set(map(tuple,v)).isdisjoint(map(tuple,r['valid'] if pool=='base' else vals[g,w['source']])):
    issues.append(pool[0]+uid);continue
   slack=min(slack,abs(min(x[0] for x in w['a'])-param[0]))
   for pred in vis:
    fit=pred[pool][uid]['fit']
    if s==27:fit=[[x,v,0] for x,v,h in fit]
    a=ev(fit,param)
    if not a or a[0] not in v or a[0][0]!=v[0][0]:wrong.append(pool[0]+uid)
  for n in [2,3]:
   js=[dict(valid=vals[f'N{n}D1P1',i],i=i) for i in range(9)]
   if any(not j['valid'] for j in js):continue
   if common(js) or not pair(js) or best(js,lambda j:order[sid].index(j['i'])//3)==9:issues.append('group')
  if sum(not {(t,kin.plans(s,2)[k-1][0]) for t,k in a if t==a[0][0]}&{(t,kin.plans(s,3)[k-1][0]) for t,k in b if t==b[0][0]} for i in range(9) for a,b in [(vals['N2D1P1',i],vals['N3D1P1',i])])<3:issues.append('N')
  scores.append((len(issues),len(wrong),abs(9-sum(min(x[0] for x in w["a"])<param[0] for pool,g,i,w,r in cases if pool=="base"))+sum(param[1:3]),-min(slack,.5),param,issues,wrong))
 return min(scores)
def tryit(sid):
 if int(sid) in [7,12,15,22,29,33,36,41,42,43,44,47,50,52]:return
 if not (V/'limited'/(sid+'.json')).exists():return
 pars=[[t,d,e] for d in (2,3,4,5) for e in (2,3,4,5) for t in [8,9,10,11,12,13,14,15,16,30]]
 if sid=="37":pars=[[t,d,e] for d in (.4,.6,.8,1,1.2) for e in (.25,.3,.4,.5) for t in range(8,17)]
 print(sid,rate(sid,pars),flush=True)
if __name__=='__main__':
 for sid in select(sys.argv[1:]):tryit(sid)

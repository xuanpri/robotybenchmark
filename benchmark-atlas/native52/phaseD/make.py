"""Counterfactual challenge distributions. Freeze prior to rendering. No solver imports, scores or images."""
from audit import *
import math,random
from engine import run,sample,plans,flight,CROSS,MULTI
T=[0,1,2,3,5]
def clock(s,p,j):
 if not p:return T[j]
 if s in (6,7,8,9,13,14,17,18,19,21,24,25,31,35,37,38,39,41,42,43,45,47,48,51,52):return [0,2.45,.15,2.95,5][j]
 if s in (11,12,10,33):return [0,1.6,1.62,3.7,5][j]
 if s in (2,4,5,16,20,23,26,28,29,30,32):return [0,3.15,.1,3.35,5][j]
 if s==27:return [4,3,2,3,5][j]
 if s==36:return [6,7,8,7,5][j]
 return T[j]
def observe(s,a,p,j,lead=0):
 t=clock(s,p,j)
 if s==27:return [1-(1-u)*math.exp(-(v-e)*t) for u,v,e in a]
 if s==36:return [-1.82+4.82*(1-abs((u+v*t)%2-1)) for u,v,_ in a]
 if s==11:return [max(0,1-(max(tau-t,0)/(tau+lead))**1.45) for tau,v,h in a]
 if s==34:return [(t+lead)/(tau+lead) for tau,v,h in a]
 if s==48:return [.05+.85*((t+lead)/(tau+lead))**1.65 for tau,v,h in a]
 return sample(s,a,p,T[j])
def alt(s,w,j,rng,trial):
 p=w['p'];t=clock(s,p,j);a=w['a'];out=[];lead=0
 if s==50:return billiard(w,t,rng,trial)
 if s in (11,34,48):
  lead=0 if t==0 else rng.uniform(.05,1.6)
  if s==11 and not t:lead=0
 shared=rng.choice([.78,.84,.89,1.11,1.16,1.22])
 for i,(x,v,h) in enumerate(a):
  vmin,vmax=(.058,.09) if s in CROSS else (.05,.073) if s==46 else (.04,.066)
  if s in (7,12,41,42,43,44) and trial>=300:vmin,vmax=.032,.142
  if s==43 and trial>=6000:vmax=.18
  if s==41 and trial>=6000:vmax=.17
  y=rng.uniform(vmin,vmax)
  if s in (11,34,48):
   z=t+(x-t)*(1+lead/t) if t else x*shared
   if s==11 and t and i: z=t+(x-t)*(1+lead/t)
   if not 6<=z<=19:return
   y=v
  elif s==1:
   initial=v*max(0,12-x)*.35+(v-y)*t
   if initial<0:y=rng.uniform(.04,v);initial=v*max(0,12-x)*.35+(v-y)*t
   z=12-initial/(.35*y)
   if z<7.5:return
  elif s==27:
   y=rng.uniform(.025,.09)+h
   z=1-(1-x)*math.exp((y-v)*t)
   if not .02<=z<=.46:return
  elif s==36:
   y=round(rng.uniform(.07,.3),3);z=(x+(v-y)*t)%2
  else:
   if s in (25,31,32):y=v*shared
   if s==47:y=rng.uniform(.29,.61)
   z=t+(x-t)*v/y
   if s in (31,32) and i and z<2:return
   if not (1<=z<=30):return
  out.append([z,y,h])
 return out,lead
def billiard(w,t,rng,trial):
 # Match positions at capture by solving backwards for initial centres, keeping masses unchanged.
 import numpy as np
 from scipy.optimize import least_squares
 a=np.array(w['a']);p=w['p'];n=len(a)
 target=np.array(w['frames'][T.index(t)])
 def f(v):
  b=np.c_[v[:n],v[n:],a[:,2]].tolist();q=flight(b,p)
  if not q or len(q['positions'])!=5:return np.ones(n)*10
  return np.array(q['positions'][T.index(t)])-target
 v=np.r_[a[:,0],a[:,1]+[rng.uniform(-.10,.10) for _ in a]]
 if t:
  v=np.r_[a[:,0],a[:,1]]+np.array([rng.uniform(-.14,.14) for _ in v])
  if np.max(abs(f(v)))>3:return
  v=least_squares(f,v,method='trf',gtol=1e-12,xtol=1e-12,max_nfev=60).x
 if np.max(abs(f(v)))>1e-8 or max(abs(v[:n]))>2.7:return
 b=np.c_[v[:n],v[n:],a[:,2]].tolist()
 q=flight(b,p)
 if not q or not q['hits'] or min(x[0] for x in q['hits'])<=1 or not 6.65<q['time']<17.42:return
 if p and not (q['positions'][2][0]<q['positions'][1][0]-.03 and q['positions'][3][0]>q['positions'][2][0]+.04):return
 return b,0
def make(s,g,ws,j,skip=-1):
 rng=random.Random(250000+s*1000+int(g[1])*100+int(g[-1])*10+j)
 n=int(g[1]);p=int(g[-1])
 for trial in range(16000 if s in (41,43) else 6000 if s!=50 else 1600):
  i=(trial+j)%len(ws);w=ws[i]
  got=alt(s,w,j,rng,trial)
  if skip>=0 and s==11 and j==4:
   lead=-rng.uniform(.12,1.5);got=([[5+(x-5)*(1+lead/5),v,h] for x,v,h in w["a"]],lead)
  if not got:continue
  b,lead=got
  if trial<=skip:continue
  if s in (27,36):
   bots=[r if s==27 else r[:2] for r in b]
   valid=old_valid(s,dict(p=p,bots=bots))
  elif s==48:
   valid=[[t,k+1] for t in range(6,17) for k,plan in enumerate(plans(s,n)) if run(s,b,p,t,plan,lambda t:[.05+.85*((t+lead)/(tau+lead))**1.65 for tau,v,h in b])]
  else:valid=evaluate(s,b,p)
  if not valid or not opts(w).isdisjoint(map(tuple,valid)):continue
  frames=[observe(s,b,p,k,lead) for k in range(5)]
  assert max(abs(x-y) for x,y in zip(frames[j],w['frames'][j]))<1e-7
  if s not in (27,36,50):
   if any(not min(-.82,min(z[i] for z in w['frames']))<=x<=max(.79,max(z[i] for z in w['frames'])) for z in frames for i,x in enumerate(z)):continue
  if max(abs(a-c) for l in range(4) for a,c in zip(w['frames'][l],frames[l]))<.019:continue
  z=dict(index=j,g=g,p=p,n=n,id=s,anchor=T[j],source=i,attempt=trial,a=b,lead=lead,valid=valid,frames=frames)
  if s==50:z['contacts']=flight(b,p)
  if s in (27,36):z['bots']=bots
  return z
def main():
 target=D/'worlds';target.mkdir(exist_ok=True)
 for sid in sys.argv[1:] or [f'{s:02}' for s in range(1,53)]:
  worlds=read('worlds/'+sid+'.json');out={};s=int(sid)
  for g,ws in worlds.items():
   out[g]=[y for j in range(5) if (y:=make(s,g,ws,j))]
  save(target/(sid+'.json'),out)
  print(sid,sum(map(len,out.values())),[g+str(set(T)-{z['anchor'] for z in a}) for g,a in out.items() if len(a)<5],flush=True)
if __name__=='__main__':main()

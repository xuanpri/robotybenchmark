from search import *
from cycle import phase
s=52;sid='52';data=loadsite(sid);p=P[sid]
def go(n):
 sub=[r for r in data if len(r[3]['a'])==n]
 a=np.array([[w['a'],*fs] for _,_,_,w,fs in sub])
 phases=np.array([[phase(s,z,w['p'],p) for z in [w['a'],*fs]] for _,_,_,w,fs in sub])
 print(n,'phase differences',np.sum(phases!=phases[:,:1]),flush=True)
 t=np.arange(8,19)
 m=np.repeat(np.eye(n),2,axis=0)*np.tile([-.58,.65],n)[:,None]+1
 best=100
 for coeff in [-10,-8,-12,10,8,-6,-4,6,12]:
  for gap in [.03,.04,.05,.02,.01,0,-.02,-.03,.06,.07,.08]:
   for power in [6,4,8,3,5,7]:
    x=np.maximum(0,np.cos(math.tau*((t[:,None]-5)/p[0]+phases[:,:,None,None]/p[1]+np.arange(n)*gap+coeff*(a[:,:,None,:,1]-.053))))**power
    q=x[:,:,:,None,:]*m;vol=q.sum(-1)
    color=abs((q*a[:,:,None,None,:,2]).sum(-1)-.5*vol)<=.135*vol
    ok=color&(x.repeat(2,-1)>0)
    for amp in [.48,.45,.5,.52,.55,.6,.7,.8,.9,1,1.1,1.2,.42,.4,.38]:
     hits=ok&(vol*amp>=.54)&(vol*amp<=1.64)
     if not hits.any((2,3)).all():continue
     if any(hits[k:k+9,0].any(1).sum(0).max()>7 for k in (0,9)):continue
     if (hits[:9,0]&hits[9:18,0]).any():continue
     if any((hits[i,0]&hits[(i-18)//5*9+w['source'],0]).any() for i,(_,_,_,w,_) in enumerate(sub) if i>=18):continue
     pick=hits.reshape(28,3,-1).argmax(-1)
     err=(pick!=pick[:,:1]).sum()
     if err<best:
      best=err;print(n,int(err),p[:2]+[amp]+p[3:8]+[gap,power,coeff],flush=True)
      if not err:return
for n in (2,3):go(n)

"""Only public instructions and decoded pixel arrays enter predict(). All templates are independent synthetic charts."""
import json,math
from special import tide_measure,refined,continuous,carousel,balls,extra,dye_features,buoy_charts
import numpy as np
from functools import lru_cache
from pathlib import Path
from physics import plans,run,sample,CROSS,LIMIT,OBS,flight
ROOT=Path(__file__).resolve().parent
catalog=json.loads((ROOT/'public.json').read_text())
T=np.array(OBS,float)
class Strip:
    def __init__(self,bank,k):
        i,self.kind,l,r,count,h=bank['slots'][k]
        self.i=int(i);self.h=float(h);self.l=float(l);self.step=(float(r)-self.l)/int(count)
        self.idx=bank[f'idx{k}'];a=bank[f'pic{k}'].astype('f')
        self.pics=a.reshape(len(a),-1)
        self.norm=(self.pics**2).sum(1)
    def compare(self,frames):
        x=frames[:,self.idx].reshape(len(frames),-1).astype('f')
        # Distance over changing RGB pixels, with sub-bin edge interpolation.
        cost=np.maximum(0,self.norm+(x*x).sum(1)[:,None]-2*(x@self.pics.T))/x.shape[1]
        idx=cost.argmin(1);out=idx.astype(float)
        for j,k in enumerate(idx):
            best=np.inf
            for d in [-1,1]:
                if not 0<=k+d<len(self.pics):continue
                diff=self.pics[k+d]-self.pics[k];a=x[j]-self.pics[k]
                f=np.clip(a@diff/max(1,diff@diff),0,1)
                err=a-f*diff;loss=err@err
                if loss<best:out[j]=k+d*f;best=loss
        return self.l+self.step*out,cost
@lru_cache(2)
def load(s,n):
    with np.load(ROOT/'banks'/f'{s:02}{n}.npz') as b:
        bank=[Strip(b,k) for k in range(len(b['slots']))]
        if s==52:
            for z in bank:
                if z.kind=="h":dye_features(z,next(c for c in bank if c.i==z.i and c.kind=="u"))
        return bank,b['ref']
def count_objects(s,frames):
    a,base=load(s,2);b,other=load(s,3)
    dynamic=np.zeros(len(base),bool)
    for chart in a+b:dynamic[chart.idx]=True
    ids=np.flatnonzero((np.max(abs(base.astype(int)-other),axis=1)>24)&~dynamic)
    if len(ids)>100:
        def loss(ref):return np.mean(np.minimum(abs(frames[0,ids].astype('f')-ref[ids]),60))
        return 2 if loss(base)<loss(other) else 3
    c=next(v for v in b if v.i==2)
    _,cost=c.compare(frames)
    null=np.mean((frames[:,c.idx].astype('f')-base[c.idx])**2,axis=(1,2))
    return 3 if np.median(cost.min(1)-null)<0 else 2

def clock(s,p):
    if not p:return T
    if s in (6,7,8,9,13,14,17,18,19,21,24,25,31,35,37,38,39,41,42,43,45,47,48,51,52):return np.array([0,2.45,.15,2.95,5])
    if s in (11,12,10,33):return np.array([0,1.6,1.62,3.7,5])
    if s in (2,4,5,16,20,23,26,28,29,30,32):return np.array([0,3.15,.1,3.35,5])
    if s==27:return np.array([4,3,2,3,5])
    return T

def grid_loss(strip,cost,u,sel=range(5)):
    result=0
    for j in sel:
        coord=np.clip((u[...,j]-strip.l)/strip.step,0,cost.shape[1]-1)
        result=result+np.interp(coord,np.arange(cost.shape[1]),cost[j]-cost[j].min())
    return result

def linear(s,c,obs,cost,p):
    clockx=clock(s,p)
    if s==22 and p:obs=obs-np.array([0,.135/.88,0,.135/.88,0])
    if s==40 and p:obs=obs-np.array([0,1.23/8,0,1.23/8,0])
    if s in (1,27):obs=-np.log(np.maximum(.01,1-obs))
    pivot=.50 if s in (7,12,15,22,29,33) else .78
    lo,hi=(.058,.09) if s in CROSS else (.05,.073) if s==46 else (.04,.066)
    if s==27:lo,hi=0,.18
    if s in (8,10,13,33,46,49,7,12,41,42,43,44):
        # Saturated or non-monotone observations. Match the entire predicted history.
        v=np.linspace(lo,hi,55)[:,None]
        tau=np.arange(5.9,20.01,.04)[None,:]
        u=pivot+(clockx-tau[...,None])*v[...,None]
        loss=grid_loss(c,cost,u,[0,1,3,4] if s==49 else range(5))
        y,x=np.unravel_index(loss.argmin(),loss.shape)
        return [tau[0,x],v[y,0],.5],float(loss[y,x])
    v,m=np.polyfit(clockx,obs,1)
    v=np.clip(v,lo,hi);m=np.mean(obs-clockx*v)
    err=float(np.mean((obs-(m+clockx*v))**2))
    if s==1:return [12-max(m,0)/(.35*v),v,.5],err
    if s==27:return [1-math.exp(-m),v,0],err
    return [(pivot-m)/v,v,.5],err
def reflected(x):return -1.82+4.82*(1-np.abs(x%2-1))
def fit36(obs,p):
    t=np.array([6,7,8,7,5]) if p else T
    q=(obs+1.82)/4.82
    r=np.linspace(-.42,.42,841)
    a=np.concatenate([q[0]-r*t[0],-q[0]-r*t[0]])
    b=np.tile(r,2)
    loss=np.sum((reflected(a[:,None]+b[:,None]*t)-obs)**2,axis=1)
    k=loss.argmin()
    return [a[k],b[k],0],float(loss[k])
def solve_old(s,a,p):
    for t in range(6 if s==27 else 7,16):
        if s==27:
            z=[1-(1-u)*math.exp(-v*(t+3)) for u,v,_ in a]
            if .49<max(z)<.57:return t,1+int(np.argmax(z))
        else:
            for i,c in enumerate([-.133,1.313]):
                for u,v,_ in a:
                    l,r=sorted([u+v*(10-t),u+v*(6-t)] if p else [u+v*t,u+v*(t+4)])
                    path=reflected(np.array([l,r,*range(math.ceil(l),math.floor(r)+1)]))
                    if path.min()<=c+.8 and path.max()>=c-.8:break
                else:return t,i+1

def predict(prompt,frames):
    s,ns=catalog[prompt]
    assert frames.shape==(5,512*320,3) and frames.dtype==np.uint8
    n=ns[0] if len(ns)==1 else count_objects(s,frames)
    bank,_=load(s,n)
    if s==16:bank=buoy_charts(n)
    by={};side={};obs=[]
    for c in bank:
        val,cost=c.compare(frames)
        if c.kind=='h':side[c.i]=(c,val,cost);continue
        key=(c.i,c.kind)
        if key not in by or cost.min(1).sum()<by[key][2].min(1).sum():by[key]=(c,val,cost)
    if s==1 and sum(by[i,'p'][2].min(1).sum() for i in range(n))<sum(by[i,'u'][2].min(1).sum() for i in range(n)):
        for i in range(n):by[i,'u']=by[i,'p']
    parts=[by[i,'u'] for i in range(n) if (i,'u') in by]
    tune=s in (1,4,8,10,11,12,13,15,24,28,30,33,35,37,38,42,43,46,49,51)
    if s==16:
        for i,(c,v,cost) in enumerate(parts):
            vv,h=tide_measure(i,frames,v)
            parts[i]=(c,vv,cost);side[i]=(c,[h],cost)
    if tune:parts=refined(s,n,parts,frames,bank)
    obs=[v.tolist() for _,v,_ in parts]
    if s==48:
        obs=[c.compare(frames)[0].tolist() for c in extra(48,n)]
        if len(parts):obs[0]=parts[0][1].tolist()
    def fit(p):
        a=[];total=0
        for i,(c,v,cost) in enumerate(parts):
            if s==36:z,loss=fit36(v,p)
            elif s==11:
                tau=np.linspace(7.5,16,851)
                loss=grid_loss(c,cost,1-(1-clock(s,p)/tau[:,None])**1.45)
                z=[tau[loss.argmin()],.05,.5];loss=loss.min()
            elif s in (25,31,32,34):
                tau=np.linspace(8.5,12.5,801)
                pred=(clock(s,p)-tau[:,None])*(.115*(-1)**i if s==25 else 1/12)
                if s==34:pred=T/tau[:,None]+p*np.array([0,.16,0,0,0])
                if s==25:pred=(pred+.5)%1-.5
                if s in (31,32):pred=np.where(pred>-.28,pred-1,pred)
                loss=grid_loss(c,cost,pred,[0] if s in (31,32) else range(5))
                z=[tau[loss.argmin()],.115 if s==25 else 1/12,.5];loss=loss.min()
            elif s==47:
                tau=np.linspace(5,12,351);freq=np.linspace(.29,.61,161)
                loss=grid_loss(c,cost,np.sin((clock(s,p)-tau[:,None])*freq[:,None,None]))
                y,x=np.unravel_index(loss.argmin(),loss.shape);z=[tau[x],freq[y],.5];loss=loss.min()
            elif s==48:
                z=[5*(.85/max(.01,obs[i][-1]-obs[i][0]))**(1/1.65),.05,.5];loss=0
            elif s==50:z=[v[0],v[1]-v[0],.55];loss=0
            else:z,loss=linear(s,c,v,cost,p)
            if tune:z,loss=continuous(s,clock(s,p),v,z)
            if s in (16,17,35):z[2]=c.h
            if i in side:z[2]=side[i][1][0] if s in (3,31,34) else float(np.median(side[i][1]))
            a.append(z);total+=loss
        if s in (31,32,34):
            for k in range(1,n):a.append([a[0][0]+[0,4,-4][k],1/12,side[k][1][0] if k in side else .5])
        return total,a,p
    _,a,p=min([fit(0),fit(1)],key=lambda x:x[0])
    if s==50:
        a,p=balls(n,frames,obs)
        from special import track_balls
        obs=track_balls(n,frames)[0].tolist()
    if s==32:
        p=int(abs(obs[0][1]-obs[0][0])>.16)
        for z,h in zip(a,carousel(n,frames,a[0][0],p,clock(s,p))):z[2]=float(h)
    if s==25:
        tau=float(np.median([r[0] for r in a]))
        for z in a:z[0]=tau
    if s==34:p=int(obs[0][1]>.18)
    pick=decide(s,a,p)
    return dict(start=pick[0] if pick else None,pick=pick[1] if pick else None,n=n,observed=obs,fit=a,mode=p)
def decide(s,a,p):
    if s in (27,36):return solve_old(s,a,p)
    if s==50 and not flight(a,p):return None
    opts=plans(s,len(a))
    for t in range(6,LIMIT.get(s,16)+1):
        for k,plan in enumerate(opts,1):
            if run(s,a,p,t,plan,lambda time:sample(s,a,p,time)):return t,k

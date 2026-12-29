"""Coupled RGB measurements using the auxiliary calibration strips."""
from pathlib import Path
from functools import lru_cache
import numpy as np
from scipy.optimize import least_squares
from physics import flight
@lru_cache(2)
def extra(s,n):
    from vision import Strip
    with np.load(Path(__file__).parent/'aux'/f'{s}{n}.npz') as b:
        return [Strip(b,k) for k in range(len(b['slots']))]
def ships(n,frames):
    e=extra(20,n);out=[]
    for f in frames:
        # Fit mean deck translation, then relative yaw from the symmetric perturbations.
        cand=[]
        for c in e:
            v,cost=c.compare(f[None]);cand.append((cost.min(),v[0]))
        x=np.median([v for _,v in cand])
        c=e[1];k=int(np.clip(round((x-c.l)/c.step),1,len(c.pics)-2))
        common=np.intersect1d(e[0].idx,np.intersect1d(e[1].idx,e[2].idx))
        def at(a,j):
            return a.pics[j].reshape(-1,3)[np.searchsorted(a.idx,common)].ravel()
        # Paired RGB residuals over the same deck pixels.
        target=f[common].ravel().astype(float);center=at(c,k)
        J=np.stack([(at(c,k+1)-at(c,k-1))/(2*c.step),(at(e[2],k)-at(e[0],k))/.34],axis=1)
        delta=np.linalg.lstsq(J,target-center,rcond=None)[0]
        m=c.l+c.step*k+delta[0];d=np.clip(delta[1],-.23,.23)
        out.append([m+d,m-d,m][:n])
    return np.array(out).T

def carousel(n,frames,phase,p,clock):
    # Recover the vertical oscillation of each horse from local RGB changes around its moving outline.
    e=extra(32,n)
    ids=e[0].idx
    for z in e[1:]:ids=np.intersect1d(ids,z.idx)
    xy=np.stack([ids%512,ids//512],axis=1)
    angles=np.arctan2((xy[:,1]-143)/.82,xy[:,0]-256)
    levels=np.array([np.sin(c.h*6) for c in e])
    order=np.argsort(levels)
    found=[]
    for i in range(n):
        residual=[]
        h=np.linspace(.1,.9,161)
        for j,t in enumerate([0,1,2,3,5]):
            if t==2 and p and i==0:continue
            f=(clock[j]-phase)/12
            if f>-.20:f-=1
            if not -1.06<=f<=-.2:continue
            k=(f-e[0].l)/e[0].step
            pos=int(np.clip(k,0,171));frac=k-pos
            phase_angle=2*np.pi*(f+[0,-1/3,1/3][i])
            use=np.cos(angles-(np.pi/2-phase_angle))>.80
            pix=ids[use]
            def row(c):
                return ((1-frac)*c.pics[pos]+frac*c.pics[pos+1]).reshape(-1,3)[np.searchsorted(c.idx,pix)].ravel()
            rgb=np.array([row(c) for c in e])[order]
            if rgb.size==0:continue
            target=frames[j,pix].ravel().astype('f')
            losses=((rgb-target)**2).mean(axis=1)
            residual.append(np.interp(np.sin(h*6+t*.62),levels[order],losses))
        found.append(h[np.argmin(np.sum(residual,axis=0))] if residual else .5)
    return found

def balls(n,frames,obs):
    # Estimate initial velocity using the two frames before first contact.
    # Fit masses and reversal mode by predicting the other three observed positions.
    u=np.asarray(obs)
    x0=u[:,0];v=u[:,1]-x0
    def residual(y,mode):
        a=np.stack([y[:n],y[n:2*n],y[2*n:]],axis=1).tolist()
        q=flight(a,mode)
        if not q or len(q['positions'])!=5:return np.full(n*5,30.)
        return (np.array(q['positions']).T-u).ravel()
    best=None
    for mode in (0,1):
        for h in ([.35,.85,.55],[.9,.35,.7],[.55,.55,.55],[.85,1,.3]):
            y=np.r_[x0,v,h[:n]]
            if np.max(abs(residual(y,mode)))>8:continue
            fit=least_squares(residual,y,args=(mode,),bounds=(np.r_[x0-.06,v-.07,[.17]*n],np.r_[x0+.06,v+.07,[1.26]*n]),loss='soft_l1',f_scale=.018,max_nfev=65)
            if best is None or fit.cost<best[0]:best=(fit.cost,fit.x,mode)
    if best:
        _,y,p=best
        return np.stack([y[:n],y[n:2*n],y[2*n:]],axis=1).tolist(),p
    return np.stack([x0,v,[.5]*n],axis=1).tolist(),0

def dye_features(c,trajectory):
    # Prefer the fixed color swatch that changes with dye but stays put along a sweep.
    take=~np.isin(c.idx,trajectory.idx)
    if take.sum()>16:
        c.idx=c.idx[take]
        c.pics=c.pics.reshape(len(c.pics),-1,3)[:,take,:].reshape(len(c.pics),-1).copy()
        c.norm=(c.pics**2).sum(1)
@lru_cache(2)
def buoy_charts(n):
    bank=extra(16,n)
    for c in bank:
        idx=np.concatenate([a.idx for a in bank if a.i!=c.i])
        keep=~np.isin(c.idx,idx)
        if keep.sum()>100:
            c.idx=c.idx[keep]
            c.pics=c.pics.reshape(len(c.pics),-1,3)[:,keep,:].reshape(len(c.pics),-1).copy()
            c.norm=(c.pics**2).sum(1)
    return bank

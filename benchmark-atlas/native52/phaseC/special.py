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
    u,mass=track_balls(n,frames)
    mass=np.clip(mass,.18,1.25)
    x0=u[:,0];v=u[:,1]-x0
    def residual(y,mode):
        a=np.stack([y[:n],y[n:2*n],y[2*n:]],axis=1).tolist()
        q=flight(a,mode)
        if not q or len(q['positions'])!=5:return np.full(n*6,30.)
        return np.r_[(np.array(q['positions']).T-u).ravel(),.025*(y[2*n:]-mass)]
    best=None
    for mode in (0,1):
        for h in (mass,[.35,.85,.55],[.9,.35,.7],[.55,.55,.55],[.85,1,.3]):
            y=np.r_[x0,v,h[:n]]
            if np.max(abs(residual(y,mode)))>8:continue
            fit=least_squares(residual,y,args=(mode,),bounds=(np.r_[x0-.06,v-.07,[.17]*n],np.r_[x0+.06,v+.07,[1.26]*n]),loss='soft_l1',f_scale=.003,max_nfev=65)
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

# Match calibrated RGB traces at sub-grid resolution without access to the episode.
@lru_cache(2)
def fine_bank(s,n):
    path=Path(__file__).parent/'aux'/f'{s:02}{n}.npz'
    if not path.exists():return
    with np.load(path) as z:
        if 'pixels' not in z:return
        return z['pixels'],z['bounds'],[z[k] for k in ('f0','f1') if k in z],{k[3:]:(z[k],z['ids'+k[3:]]) for k in z.files if k.startswith('alt')}

def refined(s,n,parts,frames,bank):
    from vision import Strip
    fine=fine_bank(s,n)
    out=[]
    for i,(c,v,cost) in enumerate(parts):
        take=c.idx
        others=[a.idx for a in bank if a.i!=i]
        if others and s in (4,35,42,43,46,51):
            clean=np.setdiff1d(take,np.concatenate(others))
            if len(clean)>90:take=clean
        if fine is not None:
            idx,bounds,fields,alt=fine
            if s==35 and c.h>.5:fields=[alt['far'][0]]
            if s==42 and n==2:fields=[alt['warm'][0]]
            ids,a,b=np.intersect1d(idx,take,return_indices=True)
            if len(ids)<30:out.append((c,v,cost));continue
            data=fields[int(c.kind=='p')][:,a,:]
            l,r=bounds
        else:
            if len(take)==len(c.idx):out.append((c,v,cost));continue
            ids=take
            data=c.pics.reshape(len(c.pics),-1,3)[:,np.searchsorted(c.idx,take),:]
            l,r=c.l,c.l+(len(data)-1)*c.step
        if s in (4,38):
            obs=[]
            for j,frame in enumerate(frames):
                if str(j) in alt and (s==38 or i==2):
                    mat,pix=alt[str(j)]
                    ix,sel,_=np.intersect1d(pix,ids,return_indices=True)
                    field=mat[:,sel]
                else:field,ix=data,ids
                # Periodic reflections and overlaid objects are capped in the template loss.
                rids=np.linspace(0,len(ix)-1,min(len(ix),450)).astype(int)
                diff=field[:,rids].astype('f')-frame[ix[rids]]
                err=np.minimum(abs(diff),18).sum((1,2))
                best=err.argmin()
                pairs=np.arange(max(best-3,0),min(best+3,len(field)-1))
                x=field[pairs].astype('f').reshape(len(pairs),-1)
                d=field[pairs+1].astype('f').reshape(len(pairs),-1)-x
                y=frame[ix].ravel()-x
                weight=1/(1+(y/12)**2)
                t=np.clip((weight*y*d).sum(1)/np.maximum(1,(weight*d*d).sum(1)),0,1)
                k=np.minimum(abs(y-t[:,None]*d),18).sum(1).argmin()
                obs.append(l+(r-l)*(pairs[k]+t[k])/(len(data)-1))
            out.append((c,np.array(obs),cost));continue
        # Shortlist with evenly distributed pixels, then use the complete RGB patch.
        sel=np.linspace(0,len(ids)-1,min(len(ids),480)).astype(int)
        sub=data[:,sel].astype('f').reshape(len(data),-1)
        target=frames[:,ids[sel]].astype('f').reshape(5,-1)
        diff=np.maximum(0,(sub*sub).sum(1)+(target*target).sum(1)[:,None]-2*target@sub.T)
        obs=[]
        for j in range(5):
            best=np.argpartition(diff[j],min(6,len(data)-1))[:6]
            pairs=np.unique(np.clip(np.r_[best-1,best],0,len(data)-2))
            x=data[pairs].astype('f').reshape(len(pairs),-1)
            d=data[pairs+1].astype('f').reshape(len(pairs),-1)-x
            a=frames[j,ids].ravel()-x
            f=np.clip((a*d).sum(1)/np.maximum(1,(d*d).sum(1)),0,1)
            err=((a-d*f[:,None])**2).sum(1)
            k=err.argmin();obs.append(l+(r-l)*(pairs[k]+f[k])/(len(data)-1))
        out.append((c,np.array(obs),cost))
    return out

def continuous(s,clock,v,orig):
    # A local template may be ambiguous on a periodic arc, clipped endpoint or occluded frame.
    pivot=.5 if s in (12,15,33) else .78
    mask=np.ones(5,bool)
    if s==15:mask[1]=False
    if s==46 and abs(v[2]-v[3])<.01:mask[2:4]=False
    if s==49:mask[2]=False
    if s==13:mask &= (v>-.29)&(v<.79)
    if s==11:
        use=(clock>0)&(v<.99)
        u=1-np.maximum(0,1-v[use])**(1/1.45)
        rate=u@clock[use]/(clock[use]@clock[use])
        return [1/rate,.05,.5],float(np.mean((u-clock[use]*rate)**2))
    if s==33:
        exp=pivot+(clock-orig[0])*orig[1]
        alt=np.sign(exp)*np.pi/3.2-v
        v=np.where(abs(alt-exp)<abs(v-exp),alt,v)
    if s==1:v=-np.log(np.maximum(.01,1-v))
    low,high=(.058,.09) if s in (12,15,33,42,43) else (.05,.073) if s==46 else (.04,.066)
    t=clock[mask];y=v[mask]
    if len(t)<2:return orig,100
    a,b=np.triu_indices(len(t),1)
    rates=np.clip((y[a]-y[b])/(t[a]-t[b]),low,high)
    offsets=y[a]-rates*t[a]
    errors=np.abs(y-(rates[:,None]*t+offsets[:,None]))
    k=np.argmin(np.minimum(errors,.005).sum(1))
    keep=errors[k]<.005
    if keep.sum()<2:keep[:]=True
    rate,bias=np.polyfit(t[keep],y[keep],1)
    rate=np.clip(rate,low,high);bias=np.mean(y[keep]-t[keep]*rate)
    if s==1:

        if v[0]<1e-5:
            bias=0.;rate=(t@y)/(t@t)
            # A single quantized edge can dominate the slope of nearly coincident loaves.
            rates=y[1:]/t[1:]
            dev=abs(rates-np.median(rates))
            if dev.max()>4*np.median(dev):
                ok=dev<dev.max()
                rate=t[1:][ok]@y[1:][ok]/(t[1:][ok]@t[1:][ok])
        tau=12-max(0,bias)/(.35*rate)
    else:tau=(pivot-bias)/rate
    return [tau,rate,.5],float(np.minimum(abs(y-t*rate-bias),.025).mean())

def sphere_features(f,i):
    import cv2
    h,s,v=cv2.split(cv2.cvtColor(f.reshape(320,512,3),cv2.COLOR_BGR2HSV))
    low,high,sat,val=[(7,21,135,110),(76,96,74,88),(126,166,45,90)][i]
    mask=((h>=low)&(h<=high)&(s>=sat)&(v>=val)).astype('uint8')
    mask[:78]=0;mask[235:]=0
    shapes,_=cv2.findContours(mask,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    contour=max(shapes,key=cv2.contourArea)
    pts=contour[:,0,:].astype(float)
    centre=np.median(pts,axis=0)
    rad=np.sqrt(cv2.contourArea(contour)/np.pi)
    fit=least_squares(lambda a:np.linalg.norm(pts-a[:2],axis=1)-a[2],np.r_[centre,rad],loss='soft_l1',f_scale=.6)
    return fit.x

def basis(x,r):
    x=(x-256)/200;r=(r-20)/5
    return np.stack([x**i*r**j for i in range(5) for j in range(3) if i+j<=4],axis=-1)

@lru_cache(1)
def sphere_map():
    with np.load(Path(__file__).parent/'aux'/'503.npz') as z:return z['map50']

def track_balls(n,frames):
    raw=np.array([[sphere_features(f,i) for f in frames] for i in range(n)])
    model=sphere_map()
    features=basis(raw[:,:,0],raw[:,:,2])
    # Perspective changes smoothly on each of the two straight sections of the track.
    pred=np.array([np.where((raw[i,:,0]>model[i,0,0])[:,None],features[i]@model[i,1:,:2],features[i]@model[i,1:,2:]) for i in range(n)])
    return pred[:,:,0],np.median(pred[:,:,1],axis=1)**2

@lru_cache(1)
def tides():
    with np.load(Path(__file__).parent/'aux'/'163.npz') as z:
        idx=z['tideIndex']
        return idx,np.stack([z[f'tide{k}'] for k in range(17)])

def tide_measure(i,frames,rough):
    # Yaw-free floating cylindrical buoys. The cap and rim translate together, tilt changes their separation.
    ids,bank=tides()
    slot=np.flatnonzero(abs(ids%512-[195,325,262][i])<16)
    curves=[]
    for f,u in zip(frames,rough):
        loc=(u+.28)/.003
        yy=[194,178,186][i]-66*u
        keep=slot[abs(ids[slot]//512-yy)<31]
        levels=np.arange(max(0,round(loc)-32),min(341,round(loc)+33))
        ref=f[ids[keep]].astype('f')
        field=bank[:,levels[0]:levels[-1]+1,:, :][:,:,keep,:]
        err=np.minimum(np.abs(field-ref),36).mean((2,3))
        curves.append((levels,err))
    # Shared tilt coefficient across the sequence.
    profile=sum(err.min(1) for levels,err in curves)
    k=profile.argmin()
    def vertex(cost,k):
        if k==0 or k==len(cost)-1:return float(k)
        return k+.5*(cost[k-1]-cost[k+1])/max(1e-8,cost[k-1]+cost[k+1]-2*cost[k])
    h=.1+.05*vertex(profile,k)
    positions=[-.28+.003*(lev[0]+vertex(e[k],e[k].argmin())) for lev,e in curves]
    return np.array(positions),h

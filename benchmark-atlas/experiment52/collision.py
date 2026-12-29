"""Frictionless ball track with a spring impulse after first contact.
Angles and speeds are researcher-only. Distances use the same coordinates as scene.js.
"""
from functools import lru_cache
from math import sqrt
def radii(a):
    return [.175+.105*sqrt(m) for x,v,m in a]
def flight(a,p):
    if a[0][1]>0:return _flight(tuple(map(tuple,a)),p)
    v=_flight(tuple((-x,-v,m) for x,v,m in a),p)
    return dict(v,side=1-v['side'],positions=[[-x for x in row] for row in v['positions']]) if v else None
@lru_cache(256)
def _flight(a,p):
    n=len(a);r=radii(a);x=[q[0] for q in a];v=[q[1] for q in a]
    mass=[q[2] for q in a]
    t=0.;captures={};hits=[];order=sorted(range(n),key=x.__getitem__)
    impulse=False
    while t<18 and 0 in order:
        events=[(19.,'done',0)]
        for when in [0,1,2,3,5]:
            if when>=t-1e-8 and when not in captures:events.append((float(when),'frame',when))
        for i in order:
            if abs(v[i])>1e-8: events.append((t+((2.89 if v[i]>0 else -2.89)-x[i])/v[i],'exit',i))
        for i,j in zip(order,order[1:]):
            if v[i]>v[j]+1e-8:
                gap=x[j]-x[i]-r[i]-r[j]
                events.append((t+max(gap,0)/(v[i]-v[j]),'hit',(i,j)))
        if p and hits and not impulse:events.append((hits[0][0]+.85,'spring',0))
        end,event,idx=min(events)
        if end<t-1e-7 or len(hits)>15:return None
        for i in order:x[i]+=(end-t)*v[i]
        t=end
        if event=='frame':captures[idx]=x[:]
        if event=='hit':
            i,j=idx
            d=2*(v[i]-v[j])/(mass[i]+mass[j])
            v[i]-=mass[j]*d;v[j]+=mass[i]*d
            hits.append([t,i,j])
            if p and len(hits)==1:v[0]=-.66
        if event=='spring':
            impulse=True
            v[0]=.91
        if event=='exit':
            if idx==0:
                return dict(time=t,side=int(x[0]>0),hits=hits,positions=list(captures.values()))
            if t<5:return None
            order.remove(idx)
        if event=='done':break
    return None

def draw_balls(r):
    m=r.uniform(.27,1.0)
    first=[[0,r.uniform(.43,.82),m],[r.uniform(.04,.54),r.uniform(-.42,-.1),r.uniform(.21,1.22)],[-2.54,r.uniform(.03,.46),r.uniform(.19,1.1)]]
    if r.random()<.5:first[2]=[2.51,-r.uniform(.04,.36),r.uniform(.18,1.25)]
    radii0=radii(first)
    first[0][0]=first[1][0]+(first[1][1]-first[0][1])*r.uniform(1.27,1.59)-sum(radii0[:2])
    if first[0][0]<-1.9:return
    results=[flight(first[:n],p) for n in (2,3) for p in (0,1)]
    if not all(v and 6.65<v['time']<17.42 and len(v['positions'])==5 for v in results):return
    if any(sum(i==0 and j==1 for _,i,j in v['hits'])<2 for v in results[1::2]):return
    if any(v['positions'][2][0] >= v['positions'][1][0]-.03 or v['positions'][3][0] < v['positions'][2][0]+.04 for v in results[1::2]):return
    if r.random()<.5:return [[-x,-v,m] for x,v,m in first]
    return first

from definitions import *
from math import hypot,atan2,sin,cos,exp,sqrt,pi,radians,degrees
import numpy as np
import cv2
from PIL import Image

def lab(rgb):
 return tuple(float(v) for v in cv2.cvtColor(np.float32([[rgb]])/255,cv2.COLOR_RGB2Lab)[0,0])

def de00(a,b):
 L,x,y=a;l,u,v=b
 c=(hypot(x,y)+hypot(u,v))/2
 g=1+.5*(1-sqrt(c**7/(c**7+25**7)))
 x*=g;u*=g
 c1,c2=hypot(x,y),hypot(u,v)
 h1,h2=degrees(atan2(y,x))%360,degrees(atan2(v,u))%360
 c=(c1+c2)/2;dh=h2-h1;h=(h1+h2)/2
 if not c1*c2:dh=0;h=h1+h2
 elif abs(dh)>180:dh+=360 if dh<0 else -360;h+=180 if h<180 else -180
 T=1-.17*cos(radians(h-30))+.24*cos(radians(2*h))+.32*cos(radians(3*h+6))-.20*cos(radians(4*h-63))
 k=((L+l)/2-50)**2
 dL=(l-L)/(1+.015*k/sqrt(20+k))
 dC=(c2-c1)/(1+.045*c)
 dH=2*sqrt(c1*c2)*sin(radians(dh/2))/(1+.015*c*T)
 rt=-2*sqrt(c**7/(c**7+25**7))*sin(radians(60*exp(-((h-275)/25)**2)))
 return sqrt(dL**2+dC**2+dH**2+rt*dC*dH)
assert abs(de00((50,2.6772,-79.7751),(50,0,-82.7485))-2.0425)<.0001

def changes(a,b):
 if not a['n'] or not b['n']:return {}
 return dict(move=round(hypot(a['x']-b['x'],a['y']-b['y']),2),
  height=round(abs(a['y']-b['y']),2),shape=round(abs(b['n']/a['n']-1),4),
  angle=round(abs((a['angle']-b['angle']+90)%180-90),2),
  color=round(de00(lab(a['rgb']),lab(b['rgb'])),2),pixels=b['change'])

def appearance(id):
 im=np.asarray(Image.open(R/'style-review/logic/covers'/f'{id}.webp').convert('RGB'))
 gray=cv2.cvtColor(im,cv2.COLOR_RGB2GRAY)
 edges=cv2.Canny(gray,50,120)>0
 edge=cv2.resize(edges.astype('float32'),(12,8),interpolation=cv2.INTER_AREA)
 palette=np.array([[49,88,87],[36,60,71],[167,118,77],[203,157,108],[242,232,212],[247,243,232],[223,122,64],[69,143,149]])
 small=cv2.resize(im,(128,80),interpolation=cv2.INTER_AREA).astype(float)
 base=(np.linalg.norm(small[:,:,None,:]-palette,axis=3).min(2)<42).mean()
 return dict(palette=float(base),plain=float((edge<.015).mean()),edge=float(edges.mean()),extreme=float(((gray<=8)|(gray>=248)).mean()),light=float(gray.mean())),edge.flatten()

def style(tasks):
 metrics={};shapes={}
 for id in tasks:metrics[id],shapes[id]=appearance(id)
 refs=[metrics[k] for k in metrics if k[:2] in cfg['reference']]
 bounds={}
 for k in refs[0]:
  v=[m[k] for m in refs];q1,q3=np.quantile(v,[.25,.75]);width=max(q3-q1,.005)
  bounds[k]=[float(q1-1.5*width),float(q3+1.5*width)]
 for id,m in metrics.items():
  notes=[k for k in m if not bounds[k][0]<=m[k]<=bounds[k][1] and (k not in ['plain','extreme'] or m[k]>bounds[k][1]) and (k!='palette' or m[k]<bounds[k][0])]
  dist,j=min((np.linalg.norm(f-shapes[id])/sqrt(len(f)),j) for j,f in shapes.items() if j[:2]!=id[:2])
  m.update(nearest=j,distance=round(float(dist),5),alerts=notes)
 cutoff=float(np.quantile([v['distance'] for v in metrics.values()],.05))
 for m in metrics.values():
  if m['distance']<=cutoff:m['alerts'].append('similar')
 write(P/'art.json',dict(reference=cfg['reference'],bounds=bounds,similarityCutoff=cutoff,metrics=metrics))
 return metrics

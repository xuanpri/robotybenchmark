from semantic import *
def crossing(v,origin,pitch,count):
 marks=origin+np.arange(count)*pitch
 return [float(k) for k in marks if (v[0]-k)*(v[1]-k)<=0 and (v[1]-k)*(v[2]-k)<=0 and (v[2]-k)*(v[3]-k)<=0]
def assess(s,w,o,m):
 a=np.array(w['frames'][:4]);v=tracks(s,w,o);n=len(v)
 def turn(x):
  d=np.diff(x);return d[0]*d[1]<0 and d[1]*d[2]<0
 def rise(x):return turn(x) and x[1]>x[0]
 def fall(x):return turn(x) and x[1]<x[0]
 def stop(x):
  b,c,d=abs(np.diff(x));return c<.1*min(b,d)
 def shared(x):return all(turn(y) for y in x)
 xyz=np.array([[b['root'][0][2:5] for b in f] for f in o])
 if s==2:
  marks=[crossing(x,1.456,.072,10) for x in v]
  return all(rise(x) for x in v) and all(marks),[v.tolist(),marks]
 if s==3:return all(col[2,0]<1.55 and min(col[[0,1,3],0])>1.65 for col in m.transpose(1,0,2)),m
 if s==4:return all(fall(x) for x in v) and np.all(m[2,:,1]) and not m[[0,1,3],:,1].any(),v
 if s==5:return all(fall(x) for x in v) and np.all(m[2,:,0]<-1),m
 if s in [6,8,9,13,14,18,35,51]:
  refs={6:(-4.71,.22,24),8:(-3.05,.18,14),9:(.08,.1,19),13:(.07,.1,25),14:(-3.45,.2,12),18:(-3.83,.25,14),35:(-2.43,.05,24),51:(-1.55,.1,18)}
  marks=[]
  for i,x in enumerate(v):
   ref=refs[s]
   if s==14 and i==2:ref=(1.05,.2,12)
   if s==35:ref=([-2.38,-3.13,-1.3][i],.05,23)
   candidates=[x]
   if s==6:
    for k in [2,5]:candidates.append(np.array([(min if k==2 else max)(p[k] for p in r[i]['parts']) for r in o]))
   marks.append([crossing(y,*ref) for y in candidates])
  return shared(v) and all(any(r) for r in marks),marks
 if s==7:return rise(v[0]) and np.all(np.diff(a[:,1:],axis=0)>0),v
 if s==10:
  z=np.linalg.norm(xyz[:,0]-xyz[:,1],axis=1)
  return z[0]>z[1] and z[3]>z[2] and all(stop(x) for x in v),z
 if s==15:
  g=m[:,0,0]
  return g[0]<g[1]>g[2] and np.all(np.diff(xyz[:,:,0],axis=0)>0),[g.tolist(),xyz[:,:,0].tolist()]
 if s==16:return rise(v[0]) and np.all(np.diff(a[:,1:],axis=0)>0),v
 if s==20:
  x=-1.47+.93*(a[:,0]+a[:,1]);yaw=.15*(a[:,0]-a[:,1])
  side=(v[:,0]-x[0])/np.cos(yaw[0])
  receiver=-x+side[:,None]*np.cos(yaw)
  g=np.abs(v-receiver)
  return all(fall(y) for y in g),g
 if s==21:
  u=m[:,0,:].T/(2*np.pi);return shared(v) and shared(u) and all(crossing(x,-2,1/12,48) for x in u),u
 if s==22:
  gap=m[:,:,1]-m[:,:,2];return np.all((gap[1]>.05)&(gap[1]<gap[0])&(gap[2]>gap[1])&(abs(gap[3])<1e-6)),gap
 if s==23:
  heat=np.array([[int(b['parts'][0][12][:2],16) for b in r] for r in o]).T
  return all(fall(x) for x in v) and all(x[2]>=x[1] for x in heat),[v.tolist(),heat.tolist()]
 if s==24:
  # Euclidean chord to the jaw pose at the transfer phase.
  end=np.array([[b['parts'][-1][8:11] for b in r] for r in o])
  z=1.38-v;g=2*np.linalg.norm((end-xyz)[:,:,[0,2]],axis=2).T*np.abs(np.sin(z/2))
  return all(fall(x) for x in g),g
 if s==28:return shared(v) and np.all(m[0,:,0]>m[1,:,0]) and np.all(m[2,:,0]>m[1,:,0]),m
 if s==29:return shared(v) and np.allclose(m[:,:,0],m[:,:,1]),m
 if s==30:return rise(v[0]) and np.all(np.diff(v[1:],axis=1)>=0),v
 if s==32:
  angle=np.unwrap(np.arctan2(xyz[:,0,0]/2.03,(xyz[:,0,2]+1.18)/1.65))
  return np.all(np.diff(angle)>0) and min(v[0,1],v[0,3])>v[0,2] and v[0,2]<.70,[angle.tolist(),v.tolist()]
 if s==33:
  # Phase motion must stall too. A turning point alone cannot satisfy this.
  return all(stop(x) for x in v) and all(stop(x) for x in a.T) and np.all(abs(np.cos(3.2*a[1:3]))>.001),[a.tolist(),v.tolist()]
 if s==34:
  path=m[:,0];return v[0,1]>v[0,0]+.9 and np.all(np.diff(path[:,0])>0) and np.all(np.diff(path[:,2])>0) and path[1,0]<-1.4<path[2,0],path
 if s==36:
  c=np.minimum(v[:,2]+1.82,3-v[:,2]);return np.all(c>abs(v[:,2]-v[:,1])) and np.all((v[:,2]-v[:,1])*(v[:,3]-v[:,2])<0),v
 if s==38:return all(fall(x) for x in m[:,:,0].T),m
 if s==40:return np.all(m[:,:,0]==np.array([0,1,1,1])[:,None]) and np.all(m[:,:,1]==np.array([0,0,0,1])[:,None]) and all(fall(x) for x in v),m
 if s==41:return all(rise(x) for x in m[:,:,0].T) and np.all(m[1,:,1]>m[2,:,1]),m
 if s==42:return all(fall(x) for x in m[:,:,0].T),m
 if s==43:return all(rise(x) and x[1]-x[2]>=.036 for x in m[:,:,1].T),m
 if s in (44,46):return any(abs(l)>.5 and abs(b)<.1 for t in m[2:] for b,l,_ in t),m
 if s==45:return all(rise(x) for x in v),v
 if s==47:return turn(v[0]) and np.max(abs(a[1:3,0]))<.96 and np.allclose(a[:,1:],np.sin((np.array([0,.35,1.35,3])[:,None]-np.array(w["a"])[1:,0])*np.array(w["a"])[1:,1])),v
 if s==48:
  pad,x=m[:,0,:].T
  return shared(v[:w["n"]]) and shared(a.T) and rise(x) and pad[0]>pad[1]<pad[2] and abs(x[2]-x[1])<abs(x[1]-x[0]),m
 if s==49:return all(x[1]>x[2]<x[3] for x in v) and np.all(m[2,:,1]),m
 if s==50:
  q=w['contacts'];hits=q['hits'];gap=abs(a[3,0]-a[3,1])-.35-.105*sum(np.sqrt(np.array(w['a'])[:2,2]))
  return turn(v[0]) and any(2<t<=3 and 0 in (i,j) for t,i,j in hits) and abs(gap)<1e-6,[hits,gap]
 if s in (11,12,17,19,25,26,27,31,37,39,52):
  flags=[test(s,v[i],list(part),w,i) for i,part in enumerate(zip(*o))]
  return all(flags) if w['p'] else any(flags),v
 raise ValueError(s)
def audit(sid):
 data=[]
 for pool,u,w,o,a,m in stream(sid):
  ok,detail=assess(int(sid),w,o,a)
  if w['p'] and any(m):ok=ok and np.all(np.max(m,axis=0)>=16)
  data.append(dict(pool=pool,id=u,p=w['p'],detected=int(ok),evidence=detail.tolist() if hasattr(detail,'tolist') else detail,visibility=m))
 save(V/'checks'/(sid+'.csv'),data)
 return [x['id'] for x in data if x['p']!=x['detected']]
if __name__=='__main__':
 (V/'checks').mkdir(exist_ok=True)
 for sid in select(sys.argv[1:]):
  f=audit(sid)
  print(sid,len(f),f[:2],flush=True)
  assert not f

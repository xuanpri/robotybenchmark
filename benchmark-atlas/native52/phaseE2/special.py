from geometry import *
out=[]
for sid in ['02','10','20','32','34','36','50']:
 for pool,path in [('base','phaseB'),('cross','phaseD')]:
  data=json.load(gzip.open(f'{path}/raw/{sid}.json.gz'))['frames']
  frames={(x['id'],x['j']):x['objects'] for x in data}
  for k,u,_,_,_,w,_ in cases(sid):
   if k!=pool or not w['p']:continue
   a=np.array(w['frames'][:4]);xyz=np.array([[o['root'][0][2:] for o in frames[u,j]] for j in range(4)])
   if sid=='10':
    v=np.linalg.norm(xyz[:,0]-xyz[:,1],axis=1);ok=v[0]>v[1]<v[3] or v[0]>v[2]<v[3];label='first_two_centres_distance'
   if sid=='02':
    v=a.max(0);ok=all(v>.5);label='max_u_not_physical_midline'
   if sid=='20':
    v=2*abs(-1.47+1.86*a[:,:2].mean(1));ok=v[0]>v[1]<v[2]>v[3];label='ship_X_separation_derived'
   if sid=='32':
    v=np.unwrap(np.arctan2(xyz[:,0,0]/2.03,(xyz[:,0,2]+1.18)/1.65));ok=all(np.diff(v)>0);label='forward_rotation'
   if sid=='34':
    v=np.minimum(a[:,0]+[0,.16,0,0],1)*3;ok=max(v)>1;label='passes_first_path_vertex'
   if sid=='36':
    v=np.minimum(a[2]+1.82,3-a[2]);ok=all(v>abs(a[2]-a[1]));label='clearance_exceeds_last_step'
   if sid=='50':
    hits=w['contacts']['hits'];v=[t for t,i,j in hits if 0 in (i,j)];ok=any(t>hits[0][0]+.85 and t<=3 for t in v);label='recontact_by_3s'
   out.append(dict(pool=pool,id=u,check=label,value=list(map(float,v)),matched=int(ok)))
  z=[r for r in out if r['pool']==pool and r['id'][:2]==sid];print(sid,pool,label,sum(r['matched'] for r in z),len(z))
save('special.csv',out)

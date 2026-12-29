"""Measured pre-decision geometry. No hidden frame contributes to event detection."""
from pixels import *
import gzip,math,colorsys
sys.path.insert(0,str(here.parent/'phaseE1'))
from evidence import cases,read,opts,proj
EPS=1e-5
def angle(part,k):return 2*math.atan2(part[k],part[19])
def trace(s,obs,i,w):
 parts=[o['parts'] for o in obs]
 def part(k,j):return [p[k][j] for p in parts]
 def root(j):return [o['root'][0][j] for o in obs]
 def rot(k,j):return np.unwrap([angle(p[k],j) for p in parts])
 def rgb(k):return np.array([list(bytes.fromhex(v)) for v in part(k,12)],float)
 if s==15 and i==0:return 'gate angle (derived)',[1.37 if w['p'] and j==1 else .12+.73*np.clip(.5-w['frames'][j][0],0,1) for j in range(4)]
 if s in (6,7,8,10,11,12,14,15,17,36,39,50):return 'X',root(2)
 if s in (2,9,13,16,19,21,22,32,37,43):return 'Y',root(3)
 if s in (18,35,42):return 'Z',root(4)
 if s in (1,3,38,41,49):return 'scaleY',part(0,14)
 if s==5:return 'edgeY',part(-1,14)
 if s==4:return 'soup RGB mean',rgb(0).mean(1)
 if s==20:return 'eye X',part(-1,8)
 if s==23:return 'heat RGB mean',rgb(0).mean(1)
 if s in (24,25,29,34):return 'rotation Y',rot(0,17)
 if s in (26,30):
  c=rgb(1 if s==26 else 2);return 'fruit R-G',c[:,0]-c[:,1]
 if s in (27,28,33,45,47):return 'rotation Z',rot(int(s in (28,45)),18)
 if s==31:return 'cabin X,Y',np.array([root(2),root(3)]).T
 if s==40:return 'feed particle Y',part(-1,9)
 if s in (44,46):return 'upstream/downstream tilt',np.abs(np.array([rot(k,18) for k in ([2,3] if s==44 else [[6,8],[18,20],[4,6]][i])]).T)
 if s==48:return 'plate angle',rot(0,18)
 if s==51:return 'package Z',part(2,10)
 if s==52:return 'bead XYZ',np.array([part(8,k) for k in (8,9,10)]).T
 raise ValueError(s)
def test(s,v,o,w,i):
 d=np.diff(v,axis=0)
 if s==1:return np.all(d < -EPS) and np.all(np.diff([sum(bytes.fromhex(q['parts'][0][12])) for q in o])<0)
 if s==3:return v[0]==v[1] and v[1]>v[2]<v[3]
 if s in (10,11,12,33):
  a,b,c=abs(d);return min(a,c)>EPS and b<.1*min(a,c)
 if s==15:return i==0 and v[0]<v[1]>v[2]
 if s==27:return d[0]>EPS and d[1]>EPS and d[2]<-EPS
 if s==32:return d[1]<-EPS and d[2]>EPS
 if s==34:return v[0]<v[1]>v[2]
 if s==36:return d[1]*d[2]<0 and min(v[2]+1.82,3-v[2])>.03
 if s==40:return d[0]<0 and d[1]>0 and d[2]<0
 if s in (44,46):return any(v[j,1]>.5 and v[j,0]<.1 for j in [2,3])
 if s==49:return v[1]>v[2]<v[3] and abs(v[2]-.06)<EPS
 if s==50:
  hits=w['contacts']['hits'];return bool(w['p']) and i==0 and hits[0][0]+.85<=3 and any(t<=3 and 0 in (l,r) and t>hits[0][0]+.85 for t,l,r in hits)
 if s==45:return d[0]>EPS and d[1]<-EPS and d[2]>EPS
 if s in (31,52):return d[0]@d[1]<0 and d[1]@d[2]<0
 if s in (2,9,16,19,37,43):return d[0]>EPS and d[1]<-EPS and d[2]>EPS
 return d[0]*d[1]<0 and d[1]*d[2]<0
def main():
 events={r['id']:r for r in rows('phaseD/events.csv')}
 pixels={(r['id'],r['eye']):r for r in rows('phaseE2/pixels.csv')}
 out=[];pairs=[];total=[]
 for s in range(1,53):
  sid=f'{s:02}';world={(pool,u):w for pool,u,_,_,_,w,_ in cases(sid)}
  prompts={(pool,u):text for pool,u,text,*_ in cases(sid)}
  decisions=read(here.parent/f'phaseE1/results/{sid}.json')
  for pool,path in [('base','phaseB'),('cross','phaseD')]:
   raw=json.load(gzip.open(f'{path}/raw/{sid}.json.gz'))['frames']
   geo={(x['id'],x['j']):x for x in raw}
   for (k,uid),w in world.items():
    if k!=pool:continue
    assert w['index']==int(uid[-1])
    n=w['n'];p=w['p'];frame=[geo[uid,j] for j in range(4)]
    tracks=[];seen=ast.literal_eval(align[pool,uid]['visible'])
    for i in range(n):
     ob=[q['objects'][i] for q in frame]
     label,v=trace(s,ob,i,w);v=np.asarray(v,float)
     ok=bool(test(s,v,ob,w,i));tracks.append(ok)
     out.append(dict(pool=pool,id=uid,object=i+1,signal=label,t0=v[0].tolist(),t1=v[1].tolist(),t2=v[2].tolist(),t3=v[3].tolist(),pattern=int(ok),limited_seen=[t[i] for t in seen[:4]]))
    total.append(dict(pool=pool,id=uid,p=p,pattern=tracks,any_pattern=int(any(tracks)),all_pattern=int(all(tracks)),mode_error=int(decisions[pool][uid]['mode']!=p)))
    if p!=1 or pool!='base':continue
    ref=uid.replace('P1','P0');a=world[pool,ref]
    assert prompts[pool,uid]==prompts[pool,ref] and a['a']==w['a'] and a.get('plans')==w.get('plans')
    obj=ast.literal_eval(events[uid]['objects'])
    full,lim=[pixels[uid,eye] for eye in ('full','limited')]
    assert ast.literal_eval(full['delta'])==ast.literal_eval(events[uid]['full'])
    pairs.append(dict(id=uid,full=full['delta'],limited=lim['delta'],full_object_delta=obj,weak=events[uid]['weak'],first_frame=int(full['initial'])+int(lim['initial']),changed=int(opts(a)!=opts(w)),disjoint=int(not opts(a)&opts(w)),early_disjoint=int(not proj(a,early=True)&proj(w,early=True)),plan_disjoint=int(not proj(a,'plan')&proj(w,'plan')),time_disjoint=int(not proj(a,'time')&proj(w,'time')),hits=w.get('contacts') and w['contacts']['hits']))
 assert len(total)==2912 and len(pairs)==936 and len(out)==7280
 save('objects.csv',out);save('pairs.csv',pairs);save('trials.csv',total)
if __name__=='__main__':main()

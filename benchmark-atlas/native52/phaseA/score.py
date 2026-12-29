from check import *
sys.path.insert(0,str(Path('../qa').resolve()))
from metrics import lab,de00,Q
from itertools import combinations
def load(stage,s):
 p=Path('phaseA',stage,f'{s:02}.json')
 if not p.exists():return
 rows=json.loads(p.read_bytes())
 if s in [25,27,28,45]:
  geom={(x['g'],str(x['i']),x['j']):x for x in json.loads(gzip.decompress(p.with_suffix('.gz').read_bytes()))}
 for row in rows:
  for k,v in enumerate(row['objects']):
   marks=v['marks']
   if s in (1,4,23,26,30,38):
    labs=[lab(x[::-1]) for x in v['bgr'] if x]
    v['de00']=round(max((de00(a,b) for a,b in combinations(labs,2)),default=0),2)
    if v['de00']<Q['deltaE00']:marks.append('色差弱')
   if s in (1,5,41,42,43):
    v['areaChange']=round((max(v['area'])-min(v['area']))/max(1,min(v['area'])),3)
    if v['areaChange']<Q['areaChange']:marks.append('轮廓弱')
   if s in (25,27,28,45):
    _,g,i=row['id'].split('-');ang=[]
    for j in range(5):
     m=pixels(geom[g,i,j]['spans'][k])
     if len(m)<3:continue
     yy,xx=np.divmod(m,512)
     a,b,_,c=np.cov([xx,yy]).ravel()
     ang.append(.5*math.degrees(math.atan2(2*b,a-c)))
    v['angle']=round(sum(abs((b-a+90)%180-90) for a,b in zip(ang,ang[1:])),2)
    if v['angle']<Q['angle']:marks.append('角度弱')
  row['marks']=sorted(set(m for v in row['objects'] for m in v['marks']))
 return rows
def summaries(rows):
 a=[v for r in rows for v in r['objects']]
 count=lambda tags:sum(bool(set(tags)&set(r['marks'])) for r in rows)
 return dict(block=count(['不足12','边界']),occluded=count(['遮挡']),weak=count(['变化弱','位移短','高度弱','轮廓弱','色差弱','角度弱']),small=count(['小目标','窄']),clear=sum(not r['marks'] for r in rows),minimum=min(min(v['area']) for v in a),ratio=min(min(v['ratio']) for v in a),alerts=sum(len(v['marks']) for v in a))
def valid(stage,s):
 if stage=='before':return True
 p=Path('phaseA',stage,f'{s:02}.probe')
 if not p.exists():return False
 a=json.loads(p.read_bytes())
 return len(a)==180 and all(z['pose'] and z['staticOK'] and z['restore'] and min(z['visible'])>=12 and sum(z['visible'])>=32 for z in a)
if __name__=='__main__':
 for s in range(1,53):
  print(f'{s:02}',names[s-1],end=' ')
  for stage in ('before','after','camera','fine','detail','last'):
   r=load(stage,s)
   if r is None:continue
   v=summaries(r)
   print(stage[0]+('' if valid(stage,s) else '!'),'/'.join(str(v[k]) for k in ['block','occluded','weak','small','clear','minimum','alerts']),end=' ')
  print()

from experiment import *
from design import value,build as generate
import math
assert generate()==jobs
prompts=set()
for g in groups:
 for view in ['full','optics']:
  for c in range(3):
   past=[]
   for i in range(c,9,3):
    j=job(view,g,i);items=build(j,past,'H1')
    prompts.add(items[0])
    assert all(x.exists() for x in items if isinstance(x,Path))
    assert not re.search('P[01]|H1|D1|N[23]|反向|回升|下降|蒸散|速度|饱和|曲线|米|%|正确答案|参数|规律', ''.join(x for x in items if isinstance(x,str)))
    past.append((j,'1 8'))
    valid=[]
    for t in range(6,16):
     a=[]
     for x,r,e in j['bots']:
      for k in range((t+3)*100):
       rate=(r-e)*(-1 if j['p'] and k<200 else 1)
       if not k and j['p']:x=1-(1-x)*math.exp(-4*(r-e))
       x+=(1-x)*rate/100
      a.append(x)
     if abs(max(a)-.53)<.04:valid.append([t,1+a.index(max(a))])
    assert valid==j['valid'],(g,i,valid,j['valid'])
assert len(prompts)==1
Path('prompt.txt').write_text(prompts.pop()+'\n'+items[-1])
for name in ['render','optics']:
 d={(k,i,t):a for k,i,t,a in map(json.loads,open(name+'.log'))}
 assert len(d)==180
 areas=[];motions=[]
 for k,js in jobs.items():
  for j in js:
   for m in range(j['n']):
    points=[d[k,j['index'],t][m] for t in times if t<5 or name=='render']
    areas.extend(x[0] for x in points)
    a,b,c=[x[1:] for x in points[1:4]]
    dot=sum((y-x)*(z-y) for x,y,z in zip(a,b,c))
    assert (dot<0)==bool(j['p']),(k,j['index'],m,dot)
    motions.extend([math.dist(a,b),math.dist(b,c)])
 print(name,'minimum pixels',min(areas),'minimum displacement',min(motions))
 assert min(areas)>=256 and min(motions)>2
print('36 worlds verified, 900 action combinations, one prompt')

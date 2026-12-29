from experiment import *
assert Path('design.json').read_bytes()==Path('../036_gallery/design.json').read_bytes()
for name in ('render','optics'):
 data={(k,i,t):c for k,i,t,c in map(json.loads,open(name+'.log'))}
 assert len(data)==360
 displacements=[]
 for k in jobs:
  if k[-1]!='1':continue
  for i,j in enumerate(jobs[k]):
   values=[]
   for m,(u,s) in enumerate(j['bots']):
    if abs((u+8*s+.5)%1-.5)<.15:continue
    a,b,c=[data[k,i,t][m] for t in [1,2,3]]
    if min(a[0],b[0],c[0])>=256 and (b[1]-a[1])*(c[1]-b[1])<0:values.append(min(abs(b[1]-a[1]),abs(c[1]-b[1])))
   assert values and max(values)>=8,(k,i,values)
   displacements.append(max(values))
 print(name,len(displacements),min(displacements))
prompts=set()
for view in ('full','limited'):
 for g in groups:
  for c in range(3):
   past=[]
   for i in range(c,9,3):
    j=job(view,g,i);items=build(j,past,g[:2])
    prompts.add(items[0])
    assert not re.search(r'反向|折返|速度|匀速|轨迹|米|%|P[01]|N[23]|H[012]|D[01]|相位|运动规律', ''.join(x for x in items if isinstance(x,str)))
    if g[1]!='0':past.append((j,'1 7'))
assert len(prompts)==1
Path('prompt.txt').write_text(prompts.pop()+'\n'+items[-1])
print('Prompt OK')

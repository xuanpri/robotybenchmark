import json,numpy as np
grids={}
for s in range(1,53):
 for n in (2,3):
  key=f'{s:02}{n}'
  slots=grids[key]=[]
  for i,kind,l,r,count,h in np.load(f'phaseC/banks/{key}.npz')['slots']:
   i,l,r,count,h=int(i),float(l),float(r),int(count),float(h)
   if s==16:
    for b in [.2,.5,.8]:slots.append([i,'u',l,r,160,b])
    continue
   if s==48 and i:
    slots.append([i,'angle',-.33,.76,300,.5]);continue
   if s==32:
    for b in [.2,.5,.8]:slots.append([0,'height',-1.08,-.18,200,b])
    continue
   if s==44:l=-.86
   if s==34:r=.8
   if s==11:r=.82
   slots.append([i,kind,l,r,160 if kind=='h' else max(count,260),h,int(kind=='p')])
   if s in (22,34,40,44) and kind=='u':slots.append([i,'pulse',l,r,240,h,1,2 if s==44 else 1])
for j in [2,3]:
 grids['043'+str(j)]=[[2,'u',-.3,.74,420,.5,0,j]]
json.dump(grids,open('phaseE1/grid.json','w'))

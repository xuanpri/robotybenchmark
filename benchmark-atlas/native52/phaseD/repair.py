from make import *
import shutil
def candidates():
 out={}
 for x in read(D/'initial/challenge.json'):
  if not x['A'] and max(x['delta'][:4])>=16:continue
  sid,g,k=x['id'].split('-');s=int(sid);j=int(k)
  ws=read('worlds/'+sid+'.json')[g];q=read(D/'initial/worlds'/(sid+'.json'))[g][j]['attempt']
  d=out.setdefault(sid,{})
  if s==43 and j==4:q=5999
  for _ in range(100):
   a=make(s,g,ws,j,q)
   if not a:break
   q=a['attempt']
   if s==11 and max(z[0]+a['lead'] for z in a['a'])>16:continue
   if s in (4,15,17,51,52) and any(not 7<=z[0]<=17 for z in a['a']):continue
   if s==27 and min(z[1]-z[2] for z in a['a'])<.045:continue
   if s==43 and j==4 and (a["source"]!=1 or a["a"][1][1]<.045):continue
   if s==12 and min(z[1] for z in a['a'])<.041:continue
   a['index']=j+5*(1+sum(w['anchor']==a['anchor'] for w in d.get(g,[])))
   d.setdefault(g,[]).append(a)
   if a['index']>=20:break
  print(sid,g,k,sum(w['index']%5==j for w in d.get(g,[])),flush=True)
 for sid,d in out.items():
  for n in '23':
   if not any(g[1]==n for g in d):
    g='N'+n+'D1P0';d[g]=[read(D/'initial/worlds'/(sid+'.json'))[g][0]]
  save(D/'candidates'/(sid+'.json'),d)
if __name__=='__main__':candidates()

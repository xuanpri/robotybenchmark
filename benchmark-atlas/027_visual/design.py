import json,random,math
from pathlib import Path
def value(b,t,p):
 a,inflow,loss=b
 return 1-(1-a)*math.exp(-(inflow-loss)*(2+abs(t-2) if p else t))
def plan(bots):
 valid=[]
 for t in range(6,16):
  a=[value(b,t+3,0) for b in bots]
  for i,v in enumerate(a):
   if .49<v<.57 and v==max(a):valid.append([t,i+1])
 return valid
def build():
 rng=random.Random(270392)
 jobs={f'N{n}D1P{p}':[] for n in (2,3) for p in (0,1)}
 for i,(w2,w3) in enumerate(zip([1,1,1,2,1,2,2,1,2],[1,3,3,2,1,2,3,1,2])):
  for _ in range(100000):
   bots=[[rng.uniform(.035,.22),rng.uniform(.045,.074),rng.uniform(.006,.024)] for j in range(3)]
   if min(b[1]-b[2] for b in bots)<.03:continue
   ok=True
   for n,w in [(2,w2),(3,w3)]:
    seq=plan(bots[:n])
    if not seq or seq[0][1]!=w or seq[0][0]<7 or len({r[1] for r in seq})>1:ok=False;break
    if n==2:last=seq[0][0]
    if w==3 and seq[0][0]>=last:ok=False;break
    for t in [seq[0][0]+3,seq[0][0]+2]:
     v=sorted(value(b,t,0) for b in bots[:n])
     if v[-1]-v[-2]<.021 or abs(v[-1]-.49)<.003:ok=False
    if not ok:break
   if ok:break
  else:raise RuntimeError(i)
  for n in [2,3]:
   valid=plan(bots[:n])
   for p in [0,1]:
    jobs[f'N{n}D1P{p}'].append(dict(index=i,n=n,p=p,bots=bots[:n],valid=valid,gold=valid[0][0],winner=valid[0][1]))
 return jobs
if __name__=='__main__':
 jobs=build()
 for k,a in jobs.items():print(k,[j['valid'][0] for j in a])
 Path('design.json').write_text(json.dumps(jobs))

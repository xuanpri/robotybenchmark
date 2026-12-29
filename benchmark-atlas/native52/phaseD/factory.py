from audit import *
def fixed(s,h):
 sid=f'{s:02}'
 base=read('worlds/'+sid+'.json');cross=read(D/'worlds'/f'{sid}.json')
 for pool in [base,cross]:
  for g,ws in pool.items():
   for w in ws:
    a=[[x,v,h[i] if isinstance(h,tuple) else h] for i,(x,v,_) in enumerate(w['a'])];v=evaluate(s,a,w['p'])
    if not v:return
    w.update(a=a,valid=v)
 if any(not pair(ws) for ws in base.values()):return
 return base,cross,sum(bool(opts(w)&opts(base[g][w['source']])) for g,ws in cross.items() for w in ws)
if __name__=='__main__':
 for s in [9,11,13,14,18,19,38,40]:
  a=[(m[-1],h/100) for h in range(10,91,5) if (m:=fixed(s,h/100))]
  print(s,sorted(a)[:6])

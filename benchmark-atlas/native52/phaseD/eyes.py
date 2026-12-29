from audit import *
def eyes(folder):
 rows=[]
 for f in sorted((D/folder).glob('??.json')):
  sid=f.stem;data=read(f)
  for g in sorted({x['g'] for x in data}):
   group=[x for x in data if x['g']==g];assert len(group)==45
   hidden=[x for x in group if x['j']==4]
   early=[x for x in group if x['j']<4]
   clear=[x for x in early if min(x['seen'])>=12 and sum(x['seen'])>=32]
   r=dict(scene=sid,group=g,full=sum(x['same'] for x in group),early=len(clear),count=min(sum(x['i']==k for x in clear) for k in range(9)),hidden=max(sum(x['seen']) for x in hidden),distinct=len({x['sha'] for x in hidden}))
   rows.append(r)
  rs=rows[-4:]
  a,b,c,d,e=(fn(r[key] for r in rs) for fn,key in zip([min,min,min,max,max],['full','early','count','hidden','distinct']))
  if a<45 or b<36 or d or e>1:print(sid,a,b,c,d,e)
 return rows
if __name__=='__main__':table(D/'base/limited.csv',eyes('limited'))

from audit import *
for f in sorted((D/(sys.argv[1] if len(sys.argv)>1 else 'predictions')).glob('??.json')):
 sid=f.stem;pp=read(f)['results'];n=0;good=0;bad=[]
 for g,ws in read(D/'worlds'/f.name).items():
  for w in ws:
   k=w['index'];j=f'{sid}-{g}-{k}';x=pp[j];a=(x['start'],x['pick'])
   if a not in opts(w) or a[0]!=min(opts(w))[0]:
    n+=1;good+=int(a in opts(w));bad.append(g[1]+g[-1]+str(k))
 if n:print(sid,n,good,' '.join(bad)[:38])

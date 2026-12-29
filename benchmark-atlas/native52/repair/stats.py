import gzip,json,glob,collections
for f in sorted(glob.glob('phaseB/raw/*gz')):
 d=json.load(gzip.open(f));a=d['frames'];b=d['native'];c=[]
 for x in b:
  w=x['wheels'];h=[round(o['hit'][0],3) if o['hit'] else 99 for o in w]
  if max(map(abs,h))>.02 or x['cuts']:c.append([x['t'],*[round(t,2) for t in x['pos']],*h])
 g=collections.Counter((round((o['gap'] or [99])[0],3),(o['gap'] or [0,0,'-'])[2]) for x in a for o in x['objects'] if 'gap'in o)
 if c or g:print(f[-10:-8],c[:1],c[-1:] if len(c)>1 else '',g.most_common(4))

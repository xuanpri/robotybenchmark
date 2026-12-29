from pathlib import Path
s=Path('development/hunt.py').read_text().replace("if s==52 else","if s in (29,52) else").replace('v=[simulate','v=[simulate').replace('  for k in (0,9,18,27):','''  pm=planset[ix0,phase[:,:,0]]
  tm=timeset[ix0,phase[:,:,0]]
  for k in (0,9,18,27):
   score+=(np.bitwise_and.reduce(pm[:,k:k+9],1)!=0)
   score+=(np.bitwise_and.reduce(tm[:,k:k+9],1)!=0)''').replace(' cache={}', ' planset=masks[:,0,:].copy();timeset=planset.copy();cache={}').replace('    cache[cachekey]=','''    if not j:
     for k,vals in enumerate(v):
      planset[i,k]=sum(1<<b for b in {y[1] for y in vals})
      timeset[i,k]=sum(1<<t for t in {y[0] for y in vals})
    cache[cachekey]=''').replace('   for k,(ma,ea)', '''   if not j:
    for k in range(bins):
     vals=simulate(s,obj,par,k)
     planset[i,k]=sum(1<<b for b in {y[1] for y in vals})
     timeset[i,k]=sum(1<<t for t in {y[0] for y in vals})
   for k,(ma,ea)''').replace('for it in range(200)','for it in range(70)')
Path('hunt.py').write_text(s)

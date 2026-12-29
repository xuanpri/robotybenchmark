from audit import *
def run():
 for s in (4,5,9,11,13,14,18,19,38,40):
  sid=f'{s:02}';stats=Counter()
  for pool in ['worlds','phaseD/worlds']:
   for g,ws in read(pool+'/'+sid+'.json').items():
    for w in ws:
     b=[[x,v,.5] for x,v,h in w['a']]
     v=evaluate(s,b,w['p'])
     if not v:stats[pool+'blocked']+=1;continue
     if v!=w['valid']:stats[pool+'changed']+=1
     if not (proj(w,early=True)&{(t,k) for t,k in v if t==v[0][0]}):stats[pool+'flip']+=1
     if pool.startswith('phase'):
      a=read('worlds/'+sid+'.json')[g][w['source']]
      if set(map(tuple,v))&set(map(tuple,evaluate(s,[[x,r,.5] for x,r,h in a['a']],w['p']))):stats['shared']+=1
  print(s,stats)
if __name__=='__main__':run()

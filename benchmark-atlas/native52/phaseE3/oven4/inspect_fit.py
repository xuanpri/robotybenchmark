import json,numpy as np
for e in ['full','limited']:
 try:r=json.load(open(e+'/01.json'))
 except:continue
 for p in ['base','cross']:
  for mode in [0,1]:
   group=[(u,x) for u,x in r[p].items() if int(u[-3])==mode]
   print(e,p,mode,'hit',sum(x['hit'] for _,x in group),'err',np.round([min(x['residual'] for _,x in group),max(x['residual'] for _,x in group)],3))
   for u,q in [(u,x) for u,x in group if not x['hit']][:3]:
    w=json.load(open(p+'/01/worlds.json'))[u.split('-')[1]][int(u[-1])]
    print(u,q['mode'],q['start'],q['pick'],w['valid'],np.round(q['fit'],5).tolist(),np.round(w['a'],5).tolist())

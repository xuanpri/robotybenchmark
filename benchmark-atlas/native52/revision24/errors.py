import json
for s in ('20','24','28'):
 d=json.load(open('phaseC/predictions/'+s+'.json'))['results'];w=json.load(open('worlds/'+s+'.json'))
 for j in [a for a in json.load(open('jobs.json'))['jobs'] if a['scene']==s]:
  x=d[j['id']]
  if [x['start'],x['pick']] not in j['valid'] or x['start']!=min(j['valid'])[0]:
   print(j['id'],x['start'],x['pick'],min(j['valid']),[[round(k-l,5) for k,l in zip(a,b)] for a,b in zip(x['fit'],w[j['group']][j['world']]['a'])])

import sys,os
sys.path.insert(0,'phaseD')
os.environ['PHASE_D_PROFILE']='fixed'
from audit import *
for r in read('phaseD/refine/before/challenge.json'):
 if r['passD']:continue
 s,g,k=r['id'].split('-')
 w=read(f'phaseD/worlds/{s}.json')[g][int(k)]
 y=read('phaseD/'+('extended' if r['policy']=='extended' else 'predictions')+'/'+s+'.json')['results'][r['id']]
 print(r['id'],r['predicted'],r['valid'][0],round(w['lead'],4))
 for u,v in zip(w['a'],y['fit']):print(' '.join(f'{x:.6f}' for x in u),'→',' '.join(f'{x:.6f}' for x in v))

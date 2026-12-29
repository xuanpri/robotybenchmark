from solve import *
os.environ['PHASE_D_PROFILE']='fixed'
sys.path.insert(0,str(DIR.parent))
from audit import read,opts
for sid in sys.argv[1:] or sites:
 a=[]
 for pool in ['base','cross']:
  f=DIR/pool/(sid+'.json')
  if not f.exists():continue
  pred=read(f)['results'];ws=read(('worlds/' if pool=='base' else 'phaseD/worlds/')+sid+'.json')
  for g,worlds in ws.items():
   for w in worlds:
    y=pred[f"{sid}-{g}-{w['index']}"];p=(y['start'],y['pick'])
    if p not in opts(w) or p[0]!=min(opts(w))[0]:a.append((pool,g,w['index'],p,min(opts(w))))
 if f.exists():print(sid,len(a),a[:5])

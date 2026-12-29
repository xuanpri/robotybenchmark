from solve import *
import importlib
with tempfile.TemporaryDirectory() as td:
 path=Path(td);prepare(path,'50','limited');os.chdir(path);sys.path.insert(0,td)
 import collision_fit as c
 import inspect
 for pool in ['base','cross']:
  for g,ws in read(V/pool/'50/worlds.json').items():
   if g!='N3D1P1':continue
   for k,w in enumerate(ws):
    f=np.stack([cv2.imread(str(V/pool/'50/limited'/g/str(k)/f'{j}.png')).reshape(-1,3) for j in range(4)])
    def capture(f,points):
     points=ref(f,points)
     np.save(V/f'fit-{pool}-{k}',points)
     return points
    ref=c.refine;c.refine=capture
    c.solve(f);c.refine=ref
    print(pool,k,flush=True)

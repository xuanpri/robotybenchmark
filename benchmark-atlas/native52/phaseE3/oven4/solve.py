from common import *
import cv2,numpy as np,subprocess,shutil,tempfile,random,textwrap
from regress import refined,regression
cv2.setNumThreads(1)
def prepare(path,sid,eye):
 C=R/'phaseC';F=D/'refine'
 for f in ['physics.py','vision.py','special.py','worker.py','public.json']:shutil.copy(C/f,path)
 for f in ['adapt.py','uncertainty.py','controlled/public-equipment.json']:shutil.copy(D/f,path)
 u=path/'uncertainty.py'
 u.write_text(u.read_text().replace('   if s==40:h[:,2]=rng.uniform(.1,.9,len(a))',''))
 policy='vision'
 if sid=='50':
  from impact import patch
  f=path/'physics.py';f.write_text(patch(f.read_text()))
 if eye=='limited':
  policy='policy'
  for f in ['policy.py','scale.py','optical.py','collision_fit.py','buoys.py','detail.py']:shutil.copy(E/f,path)
  chart=E/('optics' if folder(sid,False).parent==E else 'charts')
  (path/'charts').mkdir()
  for f in chart.glob(sid+'*'):shutil.copy(f,path/'charts')
  for sub in ['fine','zoom']:
   (path/sub).mkdir()
   for f in (E/sub).glob(sid+'*.bin'):
    if 'part' in f.name or sub=='fine' and (sid=='50' or f.stem=='043'):continue
    for q in [f,f.with_suffix('.json')]:shutil.copy(q,path/sub)
  if sid=='50':shutil.copy(E/'bias.json',path)
 else:
  for sub,src in [('banks',C),('aux',C),('strips',F)]:
   (path/sub).mkdir()
   for f in (src/sub).glob(sid+'*.npz'):shutil.copy(f,path/sub)
  if refined(sid):
   for f in ['precision.py','motion.py','sphere.py','fusion.py']:shutil.copy(F/f,path)
   policy='precision'
  elif regression(sid)==36:
   source=D/('uncertain.py' if sid in ['06','26','49','51'] else 'extended.py')
   snippet=source.read_text().split(" v=path/'vision.py';",1)[1].split(' os.chdir(path)',1)[0]
   exec('if True:\n'+" v=path/'vision.py';"+snippet,dict(path=path))
 for f in ['oven.py','optical_oven.py']:shutil.copy(V/f,path)
 (path/'cal').mkdir()
 for f in (V/'cal').glob(eye+'*'):
  if os.getenv('COARSE_ONLY') and '-fine-' in f.name:continue
  shutil.copy(f,path/'cal')
 policy='optical_oven'
 f=path/'worker.py';f.write_text(f.read_text().replace('from vision import predict','from '+policy+' import predict'))
def run(sid,eye):
 batch=list(cases(sid));random.Random(19).shuffle(batch)
 labels={j['id']:'\n'.join(j['prompt']) for j in read('jobs.json')['jobs'] if j['scene']==sid}
 with tempfile.TemporaryDirectory() as d:
  path=Path(d);prepare(path,sid,eye)
  h=hashlib.sha256()
  for f in sorted(path.rglob('*')):
   if f.is_file():h.update(f.read_bytes())
  result={'key':h.hexdigest(),'base':{},'cross':{}}
  with subprocess.Popen([sys.executable,'-I','-c','import sys;sys.path.insert(0,".");import worker'],cwd=d,stdin=subprocess.PIPE,stdout=subprocess.PIPE,env={'OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1','LD_LIBRARY_PATH':os.getenv('LD_LIBRARY_PATH','')}) as proc:
   for pool,uid,text,paths,obs,w,full in batch:
    _,g,k=uid.split('-')
    w=read(V/pool/sid/'worlds.json')[g][int(k)]
    if eye=='full':text=labels[uid if pool=='base' else f"{sid}-{g}-{w['source']}"]
    proc.stdin.write((json.dumps(text)+'\n').encode())
    rgb=[]
    for j in range(5):
     f=V/pool/sid/eye/g/k/f'{j}.png'
     assert f.is_file()
     b=f.read_bytes();rgb.append(sha(b));proc.stdin.write(cv2.imdecode(np.frombuffer(b,np.uint8),1).tobytes())
    proc.stdin.flush();q=json.loads(proc.stdout.readline());q['inputs']=rgb
    q['hit']=(q['start'],q['pick']) in proj(w,early=True)
    result[pool][uid]=q
   proc.stdin.close();assert proc.wait()==0
  (V/eye).mkdir(exist_ok=True)
  (V/eye/(sid+'.json')).write_text(json.dumps(result))
  print(sid,eye,[a+':'+k for a in ['base','cross'] for k,q in result[a].items() if not q['hit']],flush=True)
if __name__=='__main__':
 for sid in select(sys.argv[1:]):
  for eye in ['full','limited']:run(sid,eye)

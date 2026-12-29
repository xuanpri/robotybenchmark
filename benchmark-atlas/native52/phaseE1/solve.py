from evidence import *
import shutil,tempfile,subprocess,random,cv2,numpy as np
def solve(sid):
 batch=list(cases(sid));random.Random(163).shuffle(batch)
 assert len(batch)==56
 with tempfile.TemporaryDirectory() as d:
  path=Path(d)
  for file in ('physics.py','vision.py','special.py','worker.py','public.json'):shutil.copy(R/'phaseC'/file,path)
  for file in ('adapt.py','uncertainty.py','controlled/public-equipment.json'):shutil.copy(D/file,path)
  for file in ['policy.py','scale.py','optical.py','collision_fit.py','buoys.py','detail.py']:shutil.copy(E/file,path)
  f=path/'worker.py';f.write_text(f.read_text().replace('from vision import predict','from policy import predict'))
  f=path/'uncertainty.py';f.write_text(f.read_text().replace('   if s==40:h[:,2]=rng.uniform(.1,.9,len(a))',''))
  (path/'charts').mkdir()
  chartdir=E/('optics' if folder(sid,False).parent==E else 'charts')
  for file in chartdir.glob(sid+'*'):shutil.copy(file,path/'charts')
  (path/'fine').mkdir()
  for file in (E/'fine').glob(sid+'*.bin'):
   if 'part' in file.name or sid=='50':continue
   if sid=='04' and file.stem=='043':continue
   shutil.copy(file,path/'fine');shutil.copy(file.with_suffix('.json'),path/'fine')
  (path/'zoom').mkdir()
  for file in (E/'zoom').glob(sid+'*.bin'):
   shutil.copy(file,path/'zoom');shutil.copy(file.with_suffix('.json'),path/'zoom')
  if sid=="50" and (E/"bias.json").exists():shutil.copy(E/"bias.json",path)
  key=hashlib.sha256()
  for file in sorted(path.rglob('*')):
   if file.is_file():key.update(file.read_bytes())
  result={'base':{},'cross':{},'key':key.hexdigest(),'camera':chartdir.name}
  with subprocess.Popen([sys.executable,'-I','-c','import sys;sys.path.insert(0,".");import worker'],cwd=d,stdin=subprocess.PIPE,stdout=subprocess.PIPE,env={'OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1','LD_LIBRARY_PATH':os.getenv('LD_LIBRARY_PATH','')}) as proc:
   for pool,uid,text,paths,obs,w,full in batch:
    proc.stdin.write((json.dumps(text)+'\n').encode())
    for file,q in zip(paths,obs):
     data=file.read_bytes()
     assert sha(data)==q['sha']
     proc.stdin.write(cv2.imdecode(np.frombuffer(data,np.uint8),1).tobytes())
    proc.stdin.flush();response=proc.stdout.readline()
    if not response:raise RuntimeError('worker failed '+sid)
    result[pool][uid]=json.loads(response)
   proc.stdin.close();assert proc.wait()==0
  (E/'results'/(sid+'.json')).write_text(json.dumps(result))
  score(sid,batch,result)
def score(sid,batch=None,result=None):
 if batch is None:batch=list(cases(sid));result=read(E/'results'/(sid+'.json'))
 ok=[0,0];wrongn=0;wrongp=0
 for pool,uid,_,_,_,w,_ in batch:
  q=result[pool][uid]
  ok[pool=='cross']+=int((q['start'],q['pick']) in proj(w,early=True))
  wrongn+=int(q['n']!=w['n']);wrongp+=int(q['mode']!=w['p'])
 print(sid,*ok,56-sum(ok),'wrong N',wrongn,'P',wrongp,flush=True)
if __name__=='__main__':
 for sid in sys.argv[1:] or [f'{s:02}' for s in range(1,53)]:
  if sid=='50' or all((E/'charts'/f'{sid}{n}.json').exists() for n in (2,3)):solve(sid)

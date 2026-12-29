"""Frozen worker. No development or test labels cross the child process boundary."""
from solve import *
from holdout import H,params
from design import predict
import time,concurrent.futures
prompts={r['id']:'\n'.join(r['prompt']) for r in read('jobs.json')['jobs']}
def calibration(sid,eye,n):
 # Use the same two-frame event estimator as sensor.py, trained on development imagery only.
 x=np.array([[np.stack([cv2.imread(str(frames('base',f'{sid}-N{n}D1P{p}-{i}',eye)/f'{j}.png')) for j in [2,3]]).ravel() for p in (0,1)] for i in range(9)],dtype='f')
 c=x.mean(0);d=np.abs(c[1]-c[0]);roi=(d>24)&(d>2*x.std(0).sum(0))
 assert roi.any()
 return lambda im:int(np.abs(c[:,roi]-im[roi]).mean(1).argmin())
def solve_view(sid,eye):
 dest=H/(sid+'-'+eye+'.json')
 if dest.exists():return
 path=H/'base'/sid
 labels=[(g,i) for g in sorted(read(path/'worlds.json')) for i in range(9)]
 random.Random(991).shuffle(labels)
 sensor={n:calibration(sid,eye,n) for n in (2,3)} if sid in ['03','44','46','49'] else {}
 results={}
 with tempfile.TemporaryDirectory() as tmp:
  folder=Path(tmp)
  if sid=='01':
   ns=dict(globals(),V=V.parent/'oven')
   exec('def prepare('+ (V.parent/'oven/solve.py').read_text().split('def prepare(')[1].split('def run(')[0],ns)
   ns['prepare'](folder,sid,eye)
  else:prepare(folder,sid,eye)
  f=folder/'worker.py'
  # Keep a crashed fit as a failure, without losing the rest of the test.
  code=f.read_text();line=next(line for line in code.splitlines() if 'print(json.dumps(predict' in line)
  f.write_text(code.replace(line,'    try:\n    '+line+'\n    except Exception as exc:print(json.dumps({"error":str(exc)}),flush=True)'))
  with subprocess.Popen([sys.executable,'-I','-c','import sys;sys.path.insert(0,".");import worker'],cwd=tmp,stdin=subprocess.PIPE,stdout=subprocess.PIPE,env={'OPENBLAS_NUM_THREADS':'1','OMP_NUM_THREADS':'1','LD_LIBRARY_PATH':os.getenv('LD_LIBRARY_PATH','')}) as proc:
   for g,i in labels:
    uid=f'{sid}-{g}-{i}';text=prompts[uid]
    if eye=='limited':text=text.replace('全景','第一人称画面')
    raw=[(path/eye/g/str(i)/f'{j}.png').read_bytes() for j in range(5)]
    rgb=np.stack([cv2.imdecode(np.frombuffer(b,np.uint8),1) for b in raw])
    proc.stdin.write((json.dumps(text)+'\n').encode()+rgb.tobytes());proc.stdin.flush()
    q=json.loads(proc.stdout.readline())
    q['hashes']=[sha(b) for b in raw]
    try:
     mode=sensor[q['n']](rgb[2:4].ravel()) if sensor else q['mode']
     from refine import robust,circular
     q['event']=mode
     if sid in ('25','31') or sid in ('15','17') and eye=='limited' or sid=='41' and eye=='full':
      if sid in ('25','31'):circular(int(sid),q)
      else:robust(int(sid),q)
      mode=q['event']
      from design import physics
      choices=physics(int(sid),q['fit'],mode,params[sid])
      if choices:q['start'],q['pick']=choices[0]
     stock=[q['start'],q['pick']]
     pick=stock if sid=='01' else predict(int(sid),q['fit'],mode,params[sid],stock)
     q.update(event=mode,answer=pick)
    except Exception as exc:q.setdefault('error',str(exc))
    results[uid]=q
   proc.stdin.close();assert proc.wait()==0
 dest.write_text(json.dumps(results));print(sid,eye,'processed',flush=True)
if __name__=='__main__':
 todo=set(sys.argv[1:] or ['01']+sites)
 with concurrent.futures.ProcessPoolExecutor(8) as ex:
  tasks=[]
  while todo:
   for sid in sorted(todo):
    if len(list((H/'base'/sid).glob('*.gz')))==5:
     todo.remove(sid)
     for e in ['full','limited']:tasks.append(ex.submit(solve_view,sid,e))
   for t in tasks:
    if t.done():t.result()
   if todo:time.sleep(6)
  for t in tasks:t.result()

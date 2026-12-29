from common import *
import time,subprocess,concurrent.futures
def process(s):
 f=V/(s+'.log')
 with f.open('w') as stream:
  for name in ['solve','gate']:
   r=subprocess.run([sys.executable,str(V/(name+'.py')),s],stdout=stream,stderr=subprocess.STDOUT)
   if r.returncode:raise RuntimeError(f.read_text()[-900:])
 print(s,f.read_text().splitlines()[-1],flush=True)
if __name__=='__main__':
 todo=select([v for v in sys.argv[1:] if v!='--wait'])
 futures=[]
 with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
  while todo:
   for s in todo[:]:
    if '--wait' in sys.argv and len(list(V.glob(f'*/{s}/?.gz')))<10:continue
    futures.append(pool.submit(process,s));todo.remove(s)
   if todo:time.sleep(4)
  for future in futures:future.result()

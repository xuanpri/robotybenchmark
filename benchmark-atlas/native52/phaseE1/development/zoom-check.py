from solve import *
import time
from concurrent.futures import ThreadPoolExecutor
ids=['03','14','18','20','24','29','34','37','38','42','49','32']
with ThreadPoolExecutor(max_workers=3) as pool:
 futures=[]
 while ids:
  for sid in ids[:]:
   files=[E/f'zoom/{sid}{k}.bin' for k in [2,3]] if sid!='32' else [E/f'fine/323level{i}.bin' for i in range(13)]
   if all(f.exists() for f in files):
    futures.append(pool.submit(solve,sid));ids.remove(sid)
  if ids:time.sleep(4)
 for f in futures:f.result()

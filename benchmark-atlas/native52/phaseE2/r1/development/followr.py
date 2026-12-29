from run import *
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 for s in sys.argv[1:]:
  while not (V/"response.log").exists() or sum(x.startswith(s+' ') for x in (V/'response.log').read_text().splitlines())<10:time.sleep(3)
  pool.submit(process,s)

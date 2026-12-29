from run import *
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 for s in sys.argv[1:]:
  while not (V/"brake4.log").exists() or sum(x.startswith(s+' ') for x in (V/'brake4.log').read_text().splitlines())<10:time.sleep(3)
  pool.submit(process,s)

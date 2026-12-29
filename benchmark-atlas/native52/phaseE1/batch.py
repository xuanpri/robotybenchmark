from solve import *
from concurrent.futures import ThreadPoolExecutor
if __name__=='__main__':
 ids=sys.argv[1:] or [f'{s:02}' for s in range(1,53)]
 with ThreadPoolExecutor(max_workers=int(os.getenv('E1_WORKERS','3'))) as pool:list(pool.map(solve,ids))

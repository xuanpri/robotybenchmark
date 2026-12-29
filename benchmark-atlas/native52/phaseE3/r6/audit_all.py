from gates4 import *
import time,concurrent.futures
if __name__=='__main__':
 todo=set(sys.argv[1:] or ['01']+sites)
 with concurrent.futures.ProcessPoolExecutor(5) as ex:
  tasks=[]
  while todo:
   for sid in sorted(todo):
    if all((H/f'{sid}-{e}.json').exists() for e in ('full','limited')):
     todo.remove(sid);tasks.append(ex.submit(checksite,sid))
   if todo:time.sleep(5)
  for t in tasks:t.result()

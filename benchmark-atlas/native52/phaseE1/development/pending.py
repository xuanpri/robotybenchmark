from solve import *
import time
while True:
 todo=[f'{i:02}' for i in range(1,53) if not (E/'results'/f'{i:02}.json').exists()]
 if not todo:break
 for sid in todo:
  if all((E/'charts'/f'{sid}{n}.json').exists() for n in (2,3)):solve(sid)
 time.sleep(4)

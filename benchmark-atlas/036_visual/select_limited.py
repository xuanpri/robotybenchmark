from experiment import *
import shutil
top=freeze()
assert len(top)==len(set(top))==3
for g in top:
 key=g[2:]
 for i in range(9):
  src=Path('frames/optics')/key/str(i)
  dst=Path('frames/limited')/key/str(i)
  dst.mkdir(parents=True,exist_ok=True)
  for t in times:
   f=src/f'{t}.png';out=dst/f.name
   if not out.exists():shutil.copy2(f,out)
   assert f.read_bytes()==out.read_bytes()

from pathlib import Path
import numpy as np,json,sys
root=Path(__file__).resolve().parent
for file in (root/'charts').glob('*.bin'):
 name=file.stem
 target=root/'strips'/(name+'.npz')
 if target.exists() and target.stat().st_mtime>file.stat().st_mtime:continue
 cfg=json.loads(file.with_suffix('.json').read_text())
 idx=np.array(cfg['idx'])
 a=np.memmap(file,dtype=np.uint8,mode='r',shape=(len(cfg['q']),len(idx),3))
 np.savez_compressed(target.with_suffix('.new.npz'),idx=idx,images=a,bounds=cfg['bounds'])
 target.with_suffix('.new.npz').replace(target)
 print(name,flush=True)

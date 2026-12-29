from build import *
Path('aux').mkdir(exist_ok=True)
for s in (16,20,48,32,50):
    for n in (2,3):
        folder=Path('extra',str(s)+str(n))
        while not (folder/'index.json').exists():time.sleep(2)
        bank(folder,'aux')

# Preserve the joint calibration channels when refreshing the older one-dimensional strips.
import subprocess
subprocess.run([sys.executable,'spheres.py'],check=True)
subprocess.run([sys.executable,'tides.py','assemble'],check=True)

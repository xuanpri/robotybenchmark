set -e
node extra.mjs 16 >tilt.log 2>&1
~/miniconda3/envs/opsd/bin/python -c "from build import *;[bank(Path('extra',str(i)),'aux') for i in [162,163]]"

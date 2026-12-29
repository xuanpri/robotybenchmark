"""Regression on archived E4 input. Check these frames with the original observation law."""
import gates4 as gates
from holdout import *
import importlib.util,concurrent.futures
assert H.name=='reg'
spec=importlib.util.spec_from_file_location('original',V.parent/'e4/holdout.py')
original=importlib.util.module_from_spec(spec);spec.loader.exec_module(original)
gates.frame=original.frame
with concurrent.futures.ProcessPoolExecutor(4) as workers:
 list(workers.map(gates.checksite,'07 15 17 25 31 32 35 41 44 46 52'.split()))

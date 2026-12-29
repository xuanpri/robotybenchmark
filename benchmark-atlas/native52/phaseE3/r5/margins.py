from holdout import *
from domain import *
for sid in affected:
 d=read(H/'base'/sid/'worlds.json')
 print(sid,[sum(cost(int(sid),ws[i],valid) for ws in d.values()) for i in range(9)])

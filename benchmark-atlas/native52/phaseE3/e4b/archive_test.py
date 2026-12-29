from holdout import *
bad=[dict(r,replay='summary.html#'+r['id'],evidence='base/'+r['id'][:2]+'/checks.json') for r in rows(H/'pair-audit.csv') if not int(r['passes_all'])]
if bad:save(H/'counterexamples.csv',bad)
print('Unresolved pairs',len(bad))

import json,gzip,sys
for s in sys.argv[1:]:
 d=json.load(gzip.open('phaseB/raw/'+s+'.json.gz'))
 print(s,[(x['t'],[round(w['hit'][0],3) if w['hit'] else 99 for w in x['wheels']],len(x['cuts'])) for x in d['native'] if x['cuts'] or any(not w['hit'] or abs(w['hit'][0])>.02 for w in x['wheels'])][:8])

import glob,json
for path in sorted(glob.glob('evidence/??.json')):
 a=json.load(open(path)); m=[x['visible'] for x in a if x['visible'] and x['g'][1]=='3']
 print(path[9:11],sum(not x['staticOK'] for x in a),sum(not x['pose'] for x in a),sum(not x['restore'] for x in a),[min(u) for u in zip(*m)],min(x['diff'] for x in a))

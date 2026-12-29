import json,sys
# Refinement is needed only when all trays are practically tied.
d=json.load(open(sys.argv[1]))
out=[dict(observed=q['observed']) for k in ['base','cross'] for q in d[k].values() if q['mode'] and max(max(u)-min(u) for u in zip(*q['observed']))<.001]
json.dump(out,open('ambiguous.json','w'))

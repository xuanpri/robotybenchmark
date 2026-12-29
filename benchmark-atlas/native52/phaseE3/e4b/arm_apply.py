from holdout import *
from arm import estimate
from design import predict
for eye in ['full','limited']:
 path=H/f'29-{eye}.json';raw=H/f'29-{eye}-original.json'
 if not raw.exists():raw.write_bytes(path.read_bytes())
 db=read(raw)
 for q in db.values():
  estimate(q)
  q['answer']=predict(29,q['fit'],q['event'],params['29'],[q['start'],q['pick']])
 path.write_text(json.dumps(db))

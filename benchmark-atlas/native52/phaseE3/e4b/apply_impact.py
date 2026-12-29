from holdout import *
from impact_fit import correct
from design import predict
path=H/'50-limited.json';raw=H/'50-centres.json'
if not raw.exists():raw.write_bytes(path.read_bytes())
db=read(raw)
for q in db.values():
 correct(q)
 q['answer']=predict(50,q['fit'],q['event'],params['50'],[q['start'],q['pick']])
path.write_text(json.dumps(db))

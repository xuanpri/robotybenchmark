import json
from pathlib import Path
base=Path(__file__).parent
markers={}
for file in sorted((base/'final').glob('*.json')):
    d=json.loads(file.read_text())
    t=d['decision']
    last=max((r['k'] for r in d['rows'][:t+1] if any(r['limited'])),default=-1)
    marks={'初始':0,'可见历史':4}
    if 4<=last<t and not d['boundary']:marks['持续遮挡开始']=last+1
    marks['首次选择或操作前']=t-1
    marks['结果']=len(d['rows'])-1
    markers[d['id']]=marks
assert len(markers)==104
(base/'stages.json').write_text(json.dumps(markers,ensure_ascii=False,indent=1)+'\n')

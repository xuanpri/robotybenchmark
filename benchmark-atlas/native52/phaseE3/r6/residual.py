from scope import sites6
from holdout import *
from scope import sites6 as affected
from collections import defaultdict
report=[]
for sid in sites6:
 d=H/'base'/sid
 stats={r['id']:r for r in read(d/'audit'/f'{sid}.json')}
 failures=read(d/'checks.json')['fail']
 for stage,errors in failures.items():
  for uid,*args in errors:
   note=str(args)[:130]
   if stage=='A':
    note=[]
    for k,obj in enumerate(stats[uid]['objects']):
     if obj['marks']:
      note.append(f"目标 {k+1} {'、'.join(obj['marks'])}，最低可见 {min(obj['ratio']):.3f}，最小面积 {min(obj['area'])}，位移 {obj['travel']} px")
    note='。'.join(note)
   if stage in ['C','E1']:
    ans,ev,legal=args
    note=f"预测 {ans}，实际可行 {legal}，"+('可行但非最早' if ans in legal and ans[0]>legal[0][0] else '事件或动作错误')
   if stage=='E2':note=str(args)[:100]
   key=uid[:2]+'-'+uid[4]+'-'+uid[-1] if uid.startswith(sid+'-N') else sid+'-2-0'
   report.append(dict(site=sid,modified=int(sid in affected),stage=stage,uid=uid,note=note,link='summary.html#'+key))
if report:save(H/'failure-details.csv',report)
print(len(report),'stage records')
for r in report:print(r['uid'],r['stage'],r['note'])

from scope import sites6
from holdout import *
from collections import Counter
import html,ast
import generalize
from r3 import maxhit
def issues(sid):
 path=H/'base'/sid
 checks=read(path/'checks.json');events=checks['fail']
 assert len(checks['pairs'])==8 and len(checks['events'])==36 and len(checks['records'])==36
 assert all(not (row[-2] and row[-1]) for row in checks['actions'])
 items={sid+'-'+str(n)+'-'+str(i):[] for n in (2,3) for i in range(9)}
 for stage,errors in events.items():
  for row in errors:
   u=row[0]
   if u.startswith(sid+'-N'):ids=[sid+'-'+u[4]+'-'+u[-1]]
   elif u.startswith('N'):ids=[k for k in items if k[3]==u[1]]
   else:ids=list(items)
   detail={'A':'目标可读性','B':'几何与物理','C':'Full 最早动作或事件','D':'遮挡或组内对照','E1':'Limited 最早动作或事件','E2':'异常运动证据','E3':'决策因果性'}[stage]
   if stage=='B':detail='、'.join(row[1])
   if stage=='A':detail='、'.join(row[1])
   if stage in ('E2','D','E3') and len(row)>1:detail+=' '+str(row[1])[:28]
   for k in ids:items[k].append(stage+' '+detail)
 return {k:sorted(set(v)) for k,v in items.items()},dict(id=sid,actions=len(checks['actions']),**{k:len(events.get(k,[])) for k in ['A','B','C','D','E1','E2','E3']},passed=int(not events))
def publish():
 from scope import sites6 as affected
 generalize.target=affected
 generalize.run()
 qa=[];details={}
 for sid in sites6:
  items,r=issues(sid);details.update(items);qa.append(r)
 save(H/'stages.csv',qa)
 q=rows(H/'pairs.csv')
 for r in q:
  r['checks']=details[r['id']];r['passes_all']=int(int(r['strict']) and not r['checks'])
 save(H/'pair-audit.csv',q)
 assert len(details)==936
 print('Full audit',sum(r['passes_all'] for r in q),'pairs',sum(x['passed'] for x in qa),'sites')
 print('Stage issues',[(k,sum(bool(x[k]) for x in qa),sum(x[k] for x in qa)) for k in ('A','B','C','D','E1','E2','E3')])
 print('Failed',[(x['id'],[k for k in ('A','B','C','D','E1','E2','E3') if x[k]]) for x in qa if not x['passed']])
 print('branches',sum(x['actions'] for x in qa))
 file=H/'summary.html';s=file.read_text()
 s=s.replace('R3 未见种子','E4b 独立留出验证').replace('未见种子 · R3','独立留出验证 · E4b')
 s=s.replace('468 个独立抽样','468 个选入种子').replace('未按复验结果补抽。','渲染前按可行性和组内覆盖率选题，盲测后未补抽。')
 s=s.replace('<a href="summary.csv">','<a href="../../e4/test/summary.html">原 E4 对照</a><a href="pair-audit.csv">逐对验收</a><a href="stages.csv">七阶段检查</a><a href="summary.csv">')
 s=s.replace('<p id="state"></p>','<p id="state"></p><p id="quality"></p><a id="proof">本场逐项证据</a>')
 s=s.replace("const tag=r=>r.unsolved||r.overlap?",'''const stages=STAGES,flags=FLAGS
const failed=k=>!db[k].strict||flags[k].length
const tag=r=>!stages[r.id].passed?'''.replace('STAGES',json.dumps({r['id']:r for r in qa})).replace('FLAGS',json.dumps(details,ensure_ascii=False)))
 s=s.replace('第 '+chr(39),'第 '+chr(39)).replace("r.strict?'通过':'需复核'","!failed(r.id)?'通过':'需复核'").replace('!db[k].strict','failed(k)').replace('const failed=k=>failed(k)','const failed=k=>!db[k].strict').replace('fail&&db[keys[j]].strict','fail&&!failed(keys[j])&&keys[j]!==pair.value')
 s=s.replace(" const grid=el('grid')",""" el('proof').href='base/'+id+'/checks.json'
 el('quality').className=failed(k)?'warn':''
 el('quality').textContent=flags[k].length?'未通过　'+flags[k].join(' · '):'本对未触发七阶段预警'
 const grid=el('grid')""")
 s=s.replace('<th>可行题</th>','<th>七阶段预警</th><th>可行题</th>').replace("r.name+'</span></td>'+","r.name+'</span></td><td>'+['A','B','C','D','E1','E2','E3'].filter(k=>stages[r.id][k]).join(' · ')+'</td>'+")
 s=s.replace('未见种子用于检验泛化，未纳入开发集或正式认证。',f'加入 A、B、D 和异常运动等全部主测检查后，{sum(r["passes_all"] for r in q)} 对未触发预警，{sum(r["passed"] for r in qa)} 个场地整场通过。新题不计入开发集证书。')
 s=s.replace('<a href="pairs.csv">逐题证据</a>', '<a href="pairs.csv">逐题证据</a>')
 file.write_text(s)
if __name__=='__main__':publish()

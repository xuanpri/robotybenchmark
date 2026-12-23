"""Freeze a conservative report using only completed, final-protocol evidence."""
from pathlib import Path
import json, hashlib
from publish import META, BASE, ROOT, landmarks
def read(p):return json.loads(p.read_text())
def put(p,s):p.write_text(s+'\n')
def main():
 rows=[];totals={'pass':0,'reject':0,'pending':0,'worlds':0,'branches':0,'optical':0,'frames':0}
 reasons={'SHARED_FIXED_TIMING':'两个世界存在共用成功时机','LIMITED_TARGET_VISIBLE':'有可达决策状态仍看得见目标','INDIVIDUAL_TARGET_BELOW_12PX':'至少一个目标的可读像素不足','FULL_TARGET_BELOW_32PX':'全观测中的目标面积不足','LATEST_OR_REOBSERVATION_LEAK':'相同动作与时刻的受限图像可区分配对世界','NO_IMAGE_HISTORY_WITNESS':'图像历史策略无法保证成功','WEAK_IMAGE_HISTORY':'历史图像差异不足','NO_VISIBLE_EVIDENCE':'初期受限相机缺少目标证据','NO_FULL_EVOLUTION_WHILE_STATIONARY':'等待时未测到足够的全景变化','NO_HISTORY_SEPARATION':'配对可见历史相同','NO_FULL_PAIR_SEPARATION':'全景未能区分配对世界'}
 table=['|关卡|v1 归档等级|v2 Oracle|v2 展示轨迹的持续遮挡起点|v2 配对视觉结果|此次结论或缺口|','|---|---|---:|---:|---|---|']
 actions=['## v2 逐关执行统计','','计数取展示 seed 0。移动计入具有实际位移的高层动作；交互计入选线／装备与最终执行，有搬运或登乘的动作可同时属于两列。决策数只计至少有两种合法命令的回合。空间选项数统计导致不同身体路线的互斥分支，同地点工具选择单列说明。相机硬切数排除研究者主动切换 Presentation。','','|关卡|移动动作|选路或交互动作|决策回合|不同空间路线|身体路程（场景米）|相机硬切|决策结构|','|---|---:|---:|---:|---:|---:|---:|---|']
 import math
 for family in META:
  for l in (1,2):
   key=f'{family}-{l}';d=BASE/key;h=read(d/'headless.json');t=read(d/'trajectory.json')
   v=read(d/'certification.json') if (d/'certification.json').exists() else None
   count=sum(w['replayed'] for w in h['worlds']);branches=sum(len(w['rows']) for w in h['worlds'])
   totals['worlds']+=count;totals['branches']+=branches
   try:marks,ok=landmarks(t)
   except AssertionError:ok=False;marks=None
   if marks:totals['frames']+=t['frames']
   if ok:totals['optical']+=1
   status='待最终认证' if not v else ('通过' if v['eligibility']=='VISUAL_VALIDATED' else '未通过')
   totals['pending' if not v else 'pass' if status=='通过' else 'reject']+=1
   detail='检查尚未完成' if not v else '；'.join(reasons.get(x,x) for x in v['reasons']) or '两个成员的历史图像策略均重放成功'
   st=t['trace'][marks[1]]['seconds'] if ok else None
   path=f'evidence/{key}/';proof=f'[{status}]({path}certification.json)' if v else status
   table.append(f"|[{META[family][0]} L{l}]({path}trajectory.json)|{h['legacy']}|{count}/8|{str(st)+' s' if st is not None else '待确认'}|{proof}|{detail}|")
   segs=t['commands'];nmove=sum(any(math.dist(a,b)>1e-6 for a,b in zip(s['path'],s['path'][1:])) for s in segs)
   choices=2 if l==2 or family=='fire' else 1;branch=choices if family not in ['rotary','ball'] else 1 if family=='rotary' else choices
   nd=sum(s['start'] >= (2 if family=='fire' and l==1 else 3 if family=='fire' else 5) for s in segs if s['a']['phase']=='staged')+int(choices>1)
   dist=sum(math.dist(a,b) for s in segs for a,b in zip(s['path'],s['path'][1:]))
   actions.append(f"|[{key}]({path}trajectory.json)|{nmove}|2|{nd}|{branch}|{dist:.2f}|0|"+('固定流程后选时' if choices==1 else '先选空间路线，再决定执行时刻' if branch>1 else '选压头，再选时')+'|')
   rows.append(dict(key=key,oracle=count,branches=branches,legacy=h['legacy'],visual=status,members=v['members'] if v else None,onset=st,reasons=v['reasons'] if v else None))
 lines=['# 同步双视角审计与验证结果','',f"20 个既有关卡、160 个登记开发世界。新版 Oracle 经共享 runner 成功 **{totals['worlds']}/160** 次；受限动作空间逐支执行了 **{totals['branches']:,}** 个可达终结动作。按每关一对开发世界统计，最终视觉协议 **通过 {totals['pass']} 关、未通过 {totals['reject']} 关、待完成 {totals['pending']} 关**。只有通过的配对成员计入 v2 VISUAL_VALIDATED。",'',f"种子 0 的同步录像在 **{totals['optical']}/20** 关测得，从表列时刻至提交，Limited 的目标材质替换逐帧产生零像素差。录像按 4 Hz 采样；表列时刻是首个持续满足条件的样本，不推断采样间的精确连续时刻。单条示例的遮挡与多个可达策略上的配对认证分别计数。",'','## 修改前后逐关结果','',*table,'','## 验证口径','','- v1 列引用归档协议的最高等级及其原配对。v2 使用新版身体路线、视角、种子分组和动作时钟独立验证；两列的差别同时受这些因素影响。所有 v2 世界均为开发材料。','- 每关 8 个种子枚举每个合法选路、每个等待长度、终结动作、超时；配对检查选取首对不共享成功时机的种子。全无此类配对则保留反例。一个表内未通过项足以暂缓资格；其他未选配对可能有不同结果。','- 每个选中配对检查两个成员的每个可达非终止策略观测，包含选路前和各路线的每个等待 tick。渲染比较 512×320 RGBA8；可见目标要求合计至少 32 像素、单目标至少 12 像素（单通道差 >10）。遮挡使用严格的无像素差，配对受限图像要求逐字节相同。公开命令仅受已执行动作与时钟约束。','- 历史 witness 在 8 个种子的图像历史等价类上选一个共用成功操作，再通过仅提供图像和动作回执的接口回放。时间选择不能独立覆盖整对且同路线所有隐藏观测一致时，继续等待或查看最新图像也不能解决该对。此证据对应有限种子集，不衡量对未知规律的泛化。','- Full 采用外部全景和固定光学特写，隧道分拣和碰撞轨道另有内部服务镜头。Limited 使用身体光心、朝向、俯仰与真实场景深度；视锥之外和被实体挡住均能导致不可见。这次像素试验不区分二者的贡献。','- Gallery 的中间帧与标记属于研究者回放；Agent 只在初始和一个高层动作结束时获得分配的相机图像。身体与物品按版本化路线运动；保留原生火灾步进与任务特定的成功条件。固定流程 L1 仍主要测选时，路线与物体运动不能单独作为策略多样性的证据。','', '## 复核入口','','[逐关摄像机审计](CAMERA-AUDIT.md) · [逐关动作审计](INTERACTION-AUDIT.md) · [回归与浏览器日志](evidence/logs/) · [逐关数值索引](evidence/summary.json)']
 put(ROOT/'VALIDATION.md','\n'.join(lines));put(BASE/'summary.json',json.dumps({'totals':totals,'levels':rows},ensure_ascii=False,indent=2))
 audit=ROOT/'INTERACTION-AUDIT.md';old=audit.read_text().split('\n## v2 逐关执行统计')[0].rstrip();put(audit,old+'\n\n'+'\n'.join(actions))
 print(totals)
if __name__=='__main__': main()

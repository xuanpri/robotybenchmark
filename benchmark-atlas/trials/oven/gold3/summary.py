from pathlib import Path
from decimal import Decimal
import json,hashlib,os,html
os.chdir(Path(__file__).resolve().parent)
read=lambda p:json.loads(Path(p).read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
rows=[];cost=Decimal(0);times=[];tokens=0;full=limited=0;matched=0;cards=[]
for j in read('../scores.json'):
 p=Path(j['id']);tr=read(p/'trace.json')
 assert 'end' in tr and tr['outcome']!='running'
 old=read(Path('../closed')/p/'trace.json')
 assert [x['file'] for x in tr['frames'][:6]]==['0.png','1.png','2.png','3.png','5.png','6.png']
 turns=tr['turns'];route=next(x['action'][-1] for x in turns if x['action'].startswith('route'))
 calls=[];take='—';frames=[]
 for i,f in enumerate(tr['frames']):
  file=p/f['file'];assert sha(file)==f['sha']
  t=int(file.stem)
  if t<=1:
   prev=Path('../images')/f"{j['l']}-{j['s']}-{route if t>=4 else 0}-{t}-{j['v']}.png"
   if prev.exists() and sha(prev)==f['sha']:matched+=1
   else:print('different',prev)
  text='终局'
  if i<len(turns):
   a=turns[i];assert a['t']==t and a['action'] in a['legal'] and a['end']==int(Path(tr['frames'][i+1]['file']).stem)
   text='强制动作 '+a['action']
   if a['request']:
    q=a['request'];assert q['simBefore']==q['simAfter']==t and q['identical']
    req=p/f'{t}.request.json';resp=read(p/f'{t}.response.json')
    assert read(req)['reference']['sha']==sha(Path('gold.png')) and read(req)['reference']['file']=='../gold.png'
    assert sha(req)==resp['requestHash'] and read(req)['frames']==tr['frames'][:i+1] and resp['answer']==q['answer']
    assert resp['status']=='completed' and resp['model']=='gpt-6.2-sol'
    cost+=Decimal(resp['usage']['cost'].strip('¥'));tokens+=resp['usage']['total_tokens']
    times.append(q['seconds']);calls.append(str(t)+' '+q['answer'])
    text=f'<a href="{req}">输入</a> · <a href="{p}/{t}.response.json">{q["answer"]}</a> · {q["seconds"]:.1f}s'
    if q['answer']=='TAKE':take=t
  frames.append(f'<figure><img loading=lazy src="{file}"><figcaption>{f["label"]}<br>{text}</figcaption></figure>')
 win=tr['outcome']=='success'
 assert win==(f'{route}@{take}' in j['wins'])
 if j['v']=='full':full+=win
 else:limited+=win
 result='成功' if win else ('超时' if take=='—' else '选盘错误' if route not in [x[0] for x in j['wins']] else '过早' if take<min(int(x.split('@')[1]) for x in j['wins']) else '过晚')
 rows.append([j['id'],','.join(j['wins']),old['turns'][-1]['t'],['左','右'][int(route)],take,tr['end'],result,len(calls)])
 cards.append(f'<details><summary>{p}　{result}　{take} 秒出发</summary><p>{" · ".join(calls)}</p><article>{"".join(frames)}</article></details>')
title=f'Full {full}/4，Limited {limited}/4。{len(times)} 次有效响应，{tokens:,} tokens，回包费用合计 ¥{cost}。最长一次等待 {max(times):.1f} 秒，全部请求前后仿真时刻、画面、状态和合法动作一致。第 0、1 秒与旧图字节一致 {matched}/16。'
assert matched==16
print(title,*rows,sep='\n')
head=['等级-种子-视角','成功盘@出发秒（0左1右）','上轮闭环出发秒','选盘','新出发秒','完成秒','结果','请求数']
intro='01 烤箱取餐 · DMXAPI gpt-6.2-sol · low。上轮 Full 0/4，Limited 2/4。现在开局 0、1、2、3 秒连续观测，走向备餐台耗时 2 秒。L2 第 5 秒选盘，第 6 秒起每次选择等待 1 秒或出发取盘 3 秒。每次发送本视角全部已交付图和已执行动作。终帧用于评分。每次请求附同一参考图。按成功区间中心渲染，右侧为面包掩膜的逐通道中位色 #B79163。L2 两个种子都应选右，原配对未通过早期图像差异检查。新协议未重新认证。观察与色样同时变化，无法区分各自影响。'
Path('结果.md').write_text('# 01 三秒观察与金黄色参考\n\n![金黄色参考](gold.png)\n\n'+title+'\n\n'+intro+'\n\n'+'\n'.join('| '+' | '.join(map(str,row))+' |' for row in [head,['---']*8,*rows])+'\n\n离线复核在本目录执行 `OFFLINE=1 node run.mjs && python3 summary.py`。缺回包即停止，不会联网补发。\n')
Path('复跑.html').write_text('<!doctype html><meta charset=utf-8><title>01 闭环试测</title><style>body{font:16px/1.6 system-ui;color:#123431;background:#faf8f1;margin:4%}table{width:100%}td,summary{padding:8px;border-bottom:1px solid #bad0ca}summary{cursor:pointer}article{display:flex;overflow:auto}figure{margin:6px}img{width:480px}a{color:teal}</style><h2>01　烤箱取餐　/　3 秒观察 + 金黄色参考</h2><img src="gold.png" style="width:360px"><br><b>'+title+'</b><p>'+intro+'</p><table>'+''.join('<tr>'+''.join(f'<td>{v}</td>' for v in row)+'</tr>' for row in [head,*rows])+'</table><h3>点击展开，再横向滚动查看每次决定</h3>'+''.join(cards))

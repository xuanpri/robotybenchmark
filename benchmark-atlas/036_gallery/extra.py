from pathlib import Path
p=Path('analysis36.py')
s=p.read_text()
s=s.replace(" heading('第三台清洁机改变了什么？')",''' heading('错误集中在哪里？')
 bad=[r for r in f if not r['safe']]
 para(f"Full 的 {len(bad)} 次失败全部早于最早可行时刻。其中 {sum(r['error']==1 for r in bad)} 次只早 1 秒，{sum(r['hit'] for r in bad)} 次选对通道。若只看通道准确率，会漏掉多数失败。")
 para('例如 D0、P0 第三轮第一题，两机和三机在 H0、H1、H2 下共六次都选择左道并报第 11 秒，实际要等到第 12 秒。可在下表打开原始输入和回放，检查这个反复出现的边界误差。')
 def link(r):
  key=r['group']+'-'+str((r['round']-1)*3+r['chain']-1)
  return f'<a href="gallery.html#{key}-{r["view"]}">方案回放 ↗</a><a href="review.html#{key}" onclick="location.hash=\'#{key}\';location.reload()">输入 ↗</a>'
 def errors(a):
  return [[r['view'],r['group'],str(r['round'])+' / '+str(r['chain']),str(r['pick'])+' 道 / '+str(int(r['time']))+' s',str(r['winner'])+' 道 / '+str(r['gold'])+' s',link(r)] for r in a if not r['safe']]
 out.append('<details><summary>展开全部未通过的预测和对应回放</summary>')
 table(['视角','组别','轮 / 序列','模型','最早方案','核对'],errors(rows))
 out.append('</details>')
 heading('第三台清洁机改变了什么？')''')
s=s.replace(" block('相同 27 题的视角比较'",''' para('Full 有 7 组并列满分，按事前约定的组名字典序选出 3 组。三组恰好全是 N2，且 H0 与 H1 共用 D0P1 的 9 个世界，所以 27 次预测只覆盖 18 个不同世界。此对比不能说明三机的遮挡效应。')
 block('相同 27 题的视角比较' ''')
s=s.replace(" para('每个配置只有", """ para('对 180 张 Full 输入改变未来通道和时刻、切换至 P1 重渲染，全部 PNG 与已发送图像逐字节一致。该检查只排除了这些变量造成的直接渲染差异。仍未验证打乱历史、单帧、纯文本等捷径。')
 para('每个配置只有""")
p.write_text(s)

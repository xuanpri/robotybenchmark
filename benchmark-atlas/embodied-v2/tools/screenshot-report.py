"""Create an offline HTML and print layout from actual Chromium screenshots and the saved certificates."""
import html
import json
from publish import ROOT, BASE, META

def main():
 data=json.loads((BASE/'summary.json').read_text());bykey={r['key']:r for r in data['levels']};tot=data['totals']
 style="""*{box-sizing:border-box}body{background:#eeeae0;margin:0;color:#203e36;font:16px system-ui,'Atlas',sans-serif}@font-face{font-family:Atlas;src:url(../assets/fonts/embodied-report-zh.otf)}.sheet{max-width:1450px;padding:30px 34px;margin:12px auto;background:#f7f5ec}h1,h2{font:46px Georgia,Atlas,serif;margin:0 0 9px}h2{font-size:34px}p{max-width:90ch;line-height:1.55}header{border-bottom:1px solid #9fada0;padding-bottom:15px;margin-bottom:18px}a{color:#285e52}nav{display:flex;gap:18px;flex-wrap:wrap}.counts{font:25px 'DejaVu Sans',sans-serif;color:#245c4f}.cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}figure{margin:0}figure img{border:1px solid #aeb9ab;border-radius:5px;width:100%;height:auto}h3{font:20px system-ui,Atlas;margin:0 0 8px}.meta{font:14px system-ui,Atlas;color:#44665a;margin:6px 0}.status{font-weight:bold}.name{font-family:Georgia,serif}table{border-collapse:collapse;max-width:1050px;width:100%}th,td{text-align:left;border-bottom:1px solid #bbc9be;padding:4px 9px}td:first-child{width:10%}footer{border-top:1px solid #adbda9;margin-top:16px;padding-top:8px;font-size:13px}.screen{margin-top:18px}@media(max-width:700px){.cols{grid-template-columns:1fr}}@page{size:400mm 225mm;margin:0}@media print{body{background:#f7f5ec}.sheet{width:400mm;height:225mm;margin:0;max-width:none;padding:10mm;break-after:page}.sheet:last-child{break-after:auto}.screen{display:none}a{text-decoration:none;color:inherit}.cols{grid-template-columns:1fr 1fr}figure img{height:auto}.meta{font-size:14px}}"""
 lines=['<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Out of View · 浏览器实拍报告</title><style>'+style+'</style><main>',
 '<section class="sheet"><header><h1>Out of View</h1><h2>浏览器实拍与同步观测结果</h2></header>',
 f'<p class="counts">20 levels　·　{tot["worlds"]}/160 oracle replays　·　{tot["branches"]:,} terminal actions</p>',
 f'<p>每关的原始截图均来自 Chromium 实际打开的 Gallery。左、右相机在同一个世界和时刻取像。20 条展示回放均测得提交前的连续遮挡区间。更严格的配对视觉检查覆盖选定两个世界的全部可达决策观测，其中 {tot["pass"]} 关通过，{tot["reject"]} 关未通过，{tot["pending"]} 关待完成。认证只适用于报告所列开发成员。</p>',
 '<table><thead><tr><th>编号</th><th>任务</th><th>L1 配对视觉</th><th>L2 配对视觉</th></tr></thead><tbody>']
 for i,(family,(title,*_)) in enumerate(META.items(),1):
  lines.append(f'<tr><td>{i:02}</td><td><a class="name" href="#{family}">{title}</a></td><td>{bykey[family+"-1"]["visual"]}</td><td>{bykey[family+"-2"]["visual"]}</td></tr>')
 lines+=['</tbody></table><footer>截图包含研究者界面。独立传给 Agent 的是相机像素；时间轴和验证标签都在图像之外。</footer><nav class="screen"><a href="../gallery.html">打开交互 Gallery</a><a href="evidence/gallery-screenshots.pdf">实拍 PDF</a><a href="evidence/dual-view-task-plates.pdf">四时刻观测图版</a><a href="VALIDATION.md">详细报告</a></nav></section>']
 for family,(title,mechanism,occlusion,decision) in META.items():
  lines.append(f'<section class="sheet" id="{family}"><header><h2>{title}</h2>{mechanism}　/　{decision}</header><div class="cols">')
  for l in [1,2]:
   key=f'{family}-{l}';d=BASE/key;row=bykey[key];t=json.loads((d/'trajectory.json').read_text())
   sources=f'evidence/{key}/'
   lines.extend([f'<figure><h3>L{l} · {t["phases"]["commit"]:.2f} s</h3><a href="{sources}gallery.png"><img src="{sources}gallery.png" alt="{title} L{l} — Chromium capture"></a>',
    f'<figcaption><div class="meta"><span class="status">配对视觉：{row["visual"]}</span>　·　Oracle {row["oracle"]}/8　·　该录像遮挡起点 {row["onset"]} s</div><div class="meta">{", ".join(row["reasons"] or [])}</div></figcaption>',
    f'<nav class="screen"><a href="../gallery.html#{key}">打开关卡</a><a href="{sources}dual-view.mp4">同步 MP4</a><a href="{sources}trajectory.json">轨迹</a></nav></figure>'])
  lines.append(f'</div><footer>Controlled time · seed 0 · 512 × 320 per sensor　/　{occlusion}</footer></section>')
 (ROOT/'report.html').write_text('\n'.join(lines)+'</main></html>')
if __name__=='__main__':main()

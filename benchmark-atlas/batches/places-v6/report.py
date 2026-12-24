"""Build the review index from the measurements and screenshots of one Gallery run."""
import json
from html import escape
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent
cards = {p[0]: p[1:] for line in (root / '场地卡.md').read_text().splitlines()
         if line.startswith('|') and (p := line.strip('|').split('|'))[0].isdigit()}
rows = []
shortcuts = {}
overview = Image.new('RGB', (5 * 256, 3 * 182), '#f7f5ef')
draw = ImageDraw.Draw(overview)
for i, (task, (place, route, silhouette, comparison)) in enumerate(cards.items()):
    for level in ('L1', 'L2'):
        id = f'{task}-{level}'
        data = json.loads((root / 'release' / f'{id}.json').read_text())
        folder = root / 'replay' / id
        run = json.loads((folder / 'frames.json').read_text())
        stages = run['stages']
        hidden = data['onset'] is not None
        middle = 'hidden' if hidden else 'no-onset'
        assert data['id'] == run['id'] == id and data['success'] and run['manual']
        assert stages['initial'] == 0 and stages['decision'] == data['tick'] - 1
        if hidden:
            assert stages[middle] == data['onset'] and data['boundary'] == 0
        else:
            assert middle in stages
        shortcuts[id] = {('初始' if key == 'initial' else '遮挡开始' if key == 'hidden' else
                          '漏视样例' if key == 'no-onset' else '关键决定前'): stages[key]
                         for key in ('initial', middle, 'decision')}
        if level == 'L1':
            with Image.open(folder / 'initial.jpg') as image:
                tile = image.crop((0, 0, 512, 320)).resize((256, 160), Image.Resampling.LANCZOS)
            x, y = i % 5 * 256, i // 5 * 182
            overview.paste(tile, (x, y))
            draw.text((x+8,y+163),task,fill='#202a2e')
        gallery = f'gallery.html#{id}'
        baseline = json.loads((root.parent/'places-v5'/'release'/f'{id}.json').read_text())
        old_min = min(min(row['fullEach']) for row in baseline['rows'])
        frozen = id in '07-L1 07-L2 08-L1 10-L1 10-L2 18-L1 18-L2 20-L1 20-L2'.split()
        version = '冻结对照' if frozen else '本轮修订'
        figures = []
        for key, tick in stages.items():
            jpg = folder / (key + '.jpg')
            with Image.open(jpg) as image:
                assert image.size == (1024, 320)
            name = {'initial':'初始','hidden':'遮挡开始','decision':'首个关键决定前',
                    'no-onset':'未形成持续遮挡 · 决定前样例'}.get(key,key)
            rel = jpg.relative_to(root)
            figures.append(f'<figure><figcaption>{escape(name)} · {tick/4:g} s</figcaption><a href="{rel}"><img loading="lazy" src="{rel}"></a></figure>')
        full = min(r['full'] for r in data['rows'])
        each = min(min(r['fullEach']) for r in data['rows'])
        result = '有持续遮挡' if hidden else '未形成持续遮挡'
        result += '；Full 有目标低于门槛' if full < 32 or each < 12 else '；Full 像素达标'
        rows.append(f'<section><h2><a href="{gallery}">{id} · {place}</a> · {version}</h2><p>{route}{silhouette} {comparison}</p>'
                    f'<p><b>{result}</b>。最早决定 {data["first"]} @ {data["tick"]/4:g} s。决定边界 Limited 残留 {data["boundary"]} px；Full 合计 / 单目标最小 {full} / {each} px。'
                    f' 上版 Full 单目标最小 {old_min} px，提交边界 Limited 残留 {baseline["boundary"]} px。'
                    f' <a href="release/{id}.json">像素记录</a> · <a href="replay/{id}/frames.json">手动轨迹</a></p><div>{"".join(figures)}</div></section>')
overview.save(root / 'overview.jpg',quality=94)
(root/'stages.json').write_text(json.dumps(shortcuts,ensure_ascii=False,indent=2)+'\n')
(root/'审阅索引.html').write_text('''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>15 个场地 · 逐级审阅</title>
<style>body{font:16px/1.55 system-ui;margin:2vw;color:#243238;background:#faf9f4}section{border-top:1px solid #aaa}section div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:1rem}figure{margin:0}img{width:100%}a{color:#12605b}</style>
<h1>15 个场地 · 30 级时间线审阅</h1><p>点关卡名进入可批注时间线。每张左 Full、右 Limited，点击查看原尺寸。图像取开发种子 0；每 tick 为 0.25 秒。完整遮挡要求目标组直至提交前回执处仍为零像素。Full 的抽查门槛为合计 32、单目标 12 个差异像素。审阅结果只覆盖这条回放。</p>''' + ''.join(rows)+'</html>')

# One representative decision per revised venue, kept separate from the level evidence.
revised_sites = ['08','09','12','14','17','30','32','35','39','46','52']
contact = Image.new('RGB', (1024, ((len(revised_sites)+1)//2)*183), '#f6f3e9')
labels = ImageDraw.Draw(contact)
for i, site in enumerate(revised_sites):
    id = site+'-L2'
    x, y = i%2*512, i//2*183
    with Image.open(root/'replay'/id/'decision.jpg') as im:
        contact.paste(im.resize((512,160),Image.Resampling.LANCZOS), (x,y))
    labels.text((x+8,y+162),id,fill='#163734')
contact.save(root/'decision-contact.jpg',quality=93)

"""Build the side-by-side review from exact-frame captures of both editions."""
import base64
import html
import io
import json
import sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent
notes = json.loads((root / 'review-8da08015c3ad.json').read_text())['annotations']
findings = json.loads((root / 'review-findings.json').read_text())
before, after = map(Path, sys.argv[1:3])

def frame(directory, stem):
    with Image.open(directory / (stem + '.png')) as source:
        buf = io.BytesIO()
        source.convert('RGB').save(buf, 'JPEG', quality=90)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()

sections = []
for item in notes:
    level, number, time = item['level'], item['frame'], item['seconds']
    stem = f'{level}-{number}'
    pair = ''.join(f'<figure><figcaption>{label}</figcaption><img width="512" height="320" src="{frame(directory, stem)}" alt="{label} {stem}"></figure>'
                   for label, directory in [('批注版本', before), ('修订版本', after)])
    sections.append(f'<section><h2>{level} · {time:g} s</h2><blockquote>{html.escape(item["comment"])}</blockquote><div>{pair}</div><p>{html.escape(findings[stem])}</p><a href="../gallery-panorama-review.html#{level}@{time}">回放此刻</a></section>')
(root / 'feedback-review.html').write_text('''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>批注逐帧复核</title><style>body{max-width:1100px;margin:2rem auto;padding:0 1rem;background:#f5f3e9;color:#203d36;font:16px/1.6 system-ui,sans-serif}section{padding:1rem 0;border-top:1px solid #adbcae}figure{margin:0}section div{display:grid;grid-template-columns:1fr 1fr;gap:8px}img{width:100%;height:auto}blockquote{margin-left:0;border-left:3px solid #85a191;padding-left:12px}a{color:#256456}</style><h1>批注逐帧复核</h1><p>种子 0，按原 13 条批注的顺序比较同一时刻的 Full 输入。说明中的相位与读数供研究者复核。</p>''' + '\n'.join(sections) + '</html>')

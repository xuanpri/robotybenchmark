from pathlib import Path
from html import escape as h
from base64 import b64encode
import json,re

root=Path(__file__).resolve().parent
extension=root.parent/'batches/completion'

def inventory(added):
    rows=json.loads((root/'design.json').read_text())
    recent={p.stem for p in (root.parent/'batches/places-v6/release').glob('*.json')}
    built=[]
    for r in rows:
        id=r['设计 ID']
        old=re.match(r'([a-z]+)-[12] ·',r['归档 ID／来源'])
        if old or id.startswith('04-') or id in recent or id in added:
            built.append(dict(id=id,name=r['任务'],theme=r['主题'],goal=r['Agent 必须做的决定'],legacy=old[1] if old else None))
    assert len(built)==52+len(added) and len(recent)==30
    return built

def write_pages(dest,built,added,app):
    cards=[]
    review_root=root.parent/'style-review'
    layout=review_root/'layout'
    active=set(json.loads((layout/'active.json').read_text()))
    approved_file=review_root/'sites.json'
    approved=set(json.loads(approved_file.read_text())) if approved_file.exists() else set()
    for item in built:
        id=item['id']
        thumb=extension/'frames'/id/'thumb.webp' if id in added else root/'thumbs'/f'{id}.webp'
        revised=review_root/id[:2]/(id+'.webp')
        if revised.exists() and (int(id[:2])<=20 or id[:2] in approved): thumb=revised
        if id[:2] in active and (layout/(id+'.webp')).exists(): thumb=layout/(id+'.webp')
        audited=review_root/'logic'/'covers'/(id+'.webp')
        if audited.exists(): thumb=audited
        image='data:image/webp;base64,'+b64encode(thumb.read_bytes()).decode()
        cards.append(f'<a class="card" data-theme="{h(item["theme"])}" data-grade="{id[-2:]}" href="#{id}"><img width="512" height="320" loading="lazy" src="{image}" alt="{h(item["name"])}全景"><div><small>{id[:2]} <b>{id[-2:]}</b></small><h2>{h(item["name"])}</h2><p>{h(item["goal"])}</p></div></a>')
    template=(root/'layout.html').read_text().replace('26 个任务 · 52 个已建关卡',f'{len(built)//2} 个任务 · {len(built)} 个已建关卡').replace('<!-- cards -->',''.join(cards)).replace('<!-- themes -->',''.join(f'<option>{h(t)}</option>' for t in dict.fromkeys(x['theme'] for x in built)))
    reviewed_font=review_root/'logic'/'ui.otf'
    font=b64encode((reviewed_font if reviewed_font.exists() else root/'ui.otf').read_bytes()).decode()
    template=template.replace('/* font */',f'@font-face{{font-family:AtlasHan;src:url(data:font/otf;base64,{font})}}')
    for review in (False,True):
        script=app.replace('</script','<\\/script')
        if review:script+='\n'+(root/'notes.js').read_text()
        page=template.replace('<!-- app -->','<script>'+script+'</script>').replace('<!-- notes -->',(root/'notes.html').read_text() if review else '').replace('<!-- variant -->','批注版' if review else '浏览版')
        (dest/('gallery-review.html' if review else 'gallery.html')).write_text(page)

if __name__=='__main__':
    added=json.loads((extension/'published.json').read_text())
    built=inventory(added)
    (root/'inventory.json').write_text(json.dumps(built,ensure_ascii=False,indent=2))
    write_pages(root,built,added,(root/'app.bundle').read_text())

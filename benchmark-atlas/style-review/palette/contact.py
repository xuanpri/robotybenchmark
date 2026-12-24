"""Build review sheets from the exact images embedded in the two offline galleries."""
from pathlib import Path
from io import BytesIO
import base64
import re
from PIL import Image,ImageDraw,ImageFont

here=Path(__file__).resolve().parent
shelf=here.parent.parent/'collection'
reference='41 31 27 16 10 01'.split()
tasks='15 22 23 24 25 26 30 33 34 42 43 48 49 51 52'.split()
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)

def covers(page):
    source=page.read_text()
    result=dict(re.findall(r'href="#(\d\d-L[12])"><img[^>]*src="data:image/webp;base64,([^"]+)',source))
    assert len(result)==104
    return result

def card(data,level):
    return Image.open(BytesIO(base64.b64decode(data[level]))).convert('RGB')

def render(sheet,source,level,x,y,w,caption):
    h=round(w*320/512)
    sheet.paste(card(source,level).resize((w,h),Image.Resampling.LANCZOS),(x,y))
    ImageDraw.Draw(sheet).text((x+3,y+h+4),caption,fill='#244343',font=font)

old=covers(here/'before.html')
now=covers(shelf/'gallery.html')
assert now==covers(shelf/'gallery-review.html')
for key in now:
    if key[:2] not in tasks:
        assert old[key]==now[key],key
for grade in ['L1','L2']:
    sheet=Image.new('RGB',(3*388,7*266),'#f3f0e6')
    for i,n in enumerate(reference+tasks):
        level=n+'-'+grade
        render(sheet,now,level,i%3*388,i//3*266,384,level+('   /   reference' if n in reference else ''))
    sheet.save(here/(grade+'.jpg'),quality=94)
    for name,selected in [('A',tasks[:8]),('B',tasks[8:])]:
        pair=Image.new('RGB',(1040,len(selected)*350),'#f3f0e6')
        for i,n in enumerate(selected):
            level=n+'-'+grade
            render(pair,old,level,0,i*350,512,level+'    /    before')
            render(pair,now,level,528,i*350,512,level+'    /    current')
        pair.save(here/(grade+'-'+name+'.jpg'),quality=94)
print('Changed covers',sum(now[k]!=old[k] for k in now))

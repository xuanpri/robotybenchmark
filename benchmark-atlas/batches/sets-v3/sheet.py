import json,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parent
for edition in sys.argv[1:]:
 d=root/'review'/edition
 rows=json.loads((d/'index.json').read_text())
 names={r['设计 ID'][:2]:r['任务'] for r in json.loads((root/'design.json').read_text())};names.update({'04':'双锅同步出餐','oven':'烤箱取餐','conveyor':'隧道包裹分拣','dock':'潮汐浮桥','green':'温室灌溉'})
 font=ImageFont.truetype(str(root/'ui.otf'),15)
 # One semantic task per row. Group the four close comparisons together.
 order=['oven','04','conveyor','10','dock','17','green','30','46','07','08','09','12','14','18','20','32','35','39','52']
 pages=[]
 for blind in [edition.endswith('-blind')]:
  w,h=384,240
  out=Image.new('RGB',(w*3,(h+30)*len(order)),'#ecebe6');pen=ImageDraw.Draw(out)
  for n,key in enumerate(order if not blind else sorted(order,key=lambda k:__import__('hashlib').sha256(('v3-'+k).encode()).digest())):
   r=next(i for i in rows if i['key']==key);y=n*(h+30)
   for col,role in enumerate(['full','history','decision']):
    im=Image.open(d/f'{key}-{role}.png').convert('RGB')
    if blind:
     assert edition.endswith('-blind')
    out.paste(im.resize((w,h),Image.Resampling.LANCZOS),(col*w,y+30))
   if not blind:
    for col,title in enumerate([f'{key}  {names[key]}  ·  Full  0 s','Limited  ·  可见历史  1 s','Limited  ·  关键决定  '+str(r['decision']).replace('提交 ','').removesuffix('s')+' s']):
     pen.text((w*col+8,y+3),title,font=font,fill='#173930')
  out.save(d/('blind.jpg' if blind else 'contact.jpg'),quality=91)

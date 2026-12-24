"""Collect the 30 seed-0 synchronized plates without rendering episodes again."""
import json
import io
import os
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

base=Path(__file__).resolve().parent
font=ImageFont.truetype(str(base/'ui.otf'),27)
pages=[]
for spec in json.loads((base/'design.json').read_text()):
    key=spec['设计 ID']
    folder=base/'evidence'/key
    cert=json.loads((folder/'certificate.json').read_text())
    events=json.loads((folder/'trajectory.json').read_text())['commands']
    start=next(e['before']['t'] for e in events if e['a'].startswith(('act','send','store','pick')))
    end=events[-1]['after']['t']
    sheet=Image.new('RGB',(1024,1056),'#193d38')
    caption=ImageDraw.Draw(sheet)
    for r,t in enumerate((start,(start+end)/2,end)):
        cmd=[os.environ.get('FFMPEG','ffmpeg'),'-loglevel','error','-ss',str(t),'-i',str(folder/'dual-view.mp4'),'-frames:v','1','-f','image2pipe','-c:v','png','-']
        sheet.paste(Image.open(io.BytesIO(subprocess.check_output(cmd))),(0,352*r+32))
        caption.text((12,r*352+2),f'{key}    /    {t:g} s     Full',font=font,fill='white')
        caption.text((524,r*352+2),'Limited',font=font,fill='white')
    sheet.save(folder/'plate.jpg',quality=95)
    with Image.open(folder/'plate.jpg') as source:
        page=Image.new('RGB',(source.width,source.height+65),'#f6f4ee')
        page.paste(source,(0,65))
    pen=ImageDraw.Draw(page)
    pen.text((16,14),key+'　'+spec['任务'],fill='#193d38',font=font)
    status='配对通过' if cert['status']=='VISUAL_VALIDATED' else '配对未通过'
    pen.text((820,14),status,fill='#235347' if status=='配对通过' else '#924120',font=font)
    pages.append(page)
pages[0].save(base/'evidence'/'dual-view-plates.pdf',save_all=True,append_images=pages[1:],resolution=135,quality=92)

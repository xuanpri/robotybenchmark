"""Extract the Full frames spanning the 08-L1 successful pick and release."""
import io
import json
import os
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root=Path(__file__).resolve().parent
folder=root/'evidence'/'08-L1'
events=json.loads((folder/'trajectory.json').read_text())['commands']
grip=next(r['after']['t'] for r in events if r['a']=='act')
drop=events[-1]['after']['t']
times=[grip,(grip+drop)/2,drop]
sheet=Image.new('RGB',(512*3,360),'#203c39')
draw=ImageDraw.Draw(sheet)
font=ImageFont.truetype(str(root/'ui.otf'),22)
for i,(t,label) in enumerate(zip(times,['货钩接住货箱','货箱离开货架','货箱放入接收筐'])):
    cmd=[os.environ.get('FFMPEG','ffmpeg'),'-loglevel','error','-ss',str(t),'-i',str(folder/'dual-view.mp4'),'-frames:v','1','-vf','crop=512:320:0:0','-f','image2pipe','-c:v','png','-']
    image=Image.open(io.BytesIO(subprocess.check_output(cmd)))
    sheet.paste(image,(512*i,40))
    draw.text((512*i+12,4),f'{t:g} s    {label}',font=font,fill='white')
sheet.save(folder/'pickup-sequence.jpg',quality=96)

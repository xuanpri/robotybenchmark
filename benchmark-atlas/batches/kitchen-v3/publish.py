"""Produce dual-view plates and MP4s from the rendered Oracle frame sequence."""
import json
import os
import shutil
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

base = Path(__file__).resolve().parent / 'evidence'
ff = os.environ.get('FFMPEG') or shutil.which('ffmpeg')
if not ff:
    raise SystemExit('Set FFMPEG to an encoder with libx264')
font = lambda size: ImageFont.truetype('DejaVuSans.ttf', size)
sheets = []
for level in (1, 2):
    root = base / f'04-L{level}'
    trace = json.loads((root/'trajectory.json').read_text())
    cert = json.loads((root/'certificate.json').read_text())
    frames = trace['frames']
    end = trace['commands'][-1]['end']
    assert len(frames) == 4*end+1 and trace['outcome'] == 'success'
    video = root/'dual-view.mp4'
    cmd = [ff,'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1024x374','-r','4','-i','-','-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',str(video)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for i, item in enumerate(frames):
            t = item['state']['time']
            assert t == i / 4
            image = Image.new('RGB',(1024,374),'#203e38')
            with Image.open(root/'frames'/f'{i:03}.jpg') as pair:
                assert pair.size == (1024,320)
                image.paste(pair,(0,25))
            d = ImageDraw.Draw(image)
            d.text((8,3),'FULL',font=font(15));d.text((520,3),'LIMITED',font=font(15))
            d.text((8,350),f'04-L{level}   /   seed 0   /   t = {t:05.2f} s',font=font(15))
            proc.stdin.write(image.tobytes())
        proc.stdin.close()
        if proc.wait(): raise RuntimeError('Video encoding failed')
    decoded = subprocess.check_output([ff,'-loglevel','error','-i',str(video),'-f','framemd5','-'],text=True)
    assert sum(s.startswith('0,') for s in decoded.splitlines()) == len(frames)
    (root/'video.framemd5').write_text(decoded)
    sheet=Image.new('RGB',(2130,738),'#f5f3e9')
    g=ImageDraw.Draw(sheet); ink='#203e38'
    g.text((18,10),f'04-L{level}   /   Two-pan kitchen service',font=font(30),fill=ink)
    g.text((18,54),'Insulated transfer: choose the removal order' if level==1 else 'Cooling rack: choose removal order and joint plating time',font=font(22),fill=ink)
    for col,(t,label) in enumerate([(0,'Initial evidence'),(1,'Second observation'),(3,'Blind decision'),(4,'First pan off heat'),(end,'Service complete')]):
        x=75+410*col
        g.text((x,100),f'{label}  /  {t} s',font=font(18),fill=ink)
        with Image.open(root/'frames'/f'{4*t:03}.jpg') as pair:
            for row in [0,1]:
                view=pair.crop((row*512,0,(row+1)*512,320)).resize((404,253),Image.Resampling.LANCZOS)
                sheet.paste(view,(x,138+row*263))
    for i,label in enumerate(['Full','Limited']):g.text((7,240+263*i),label,font=font(17),fill=ink)
    g.text((18,685),f'Seed 0 demonstration   /   Same world, tick and actions   /   Development pair 0 + 1: {cert["status"]}',font=font(19),fill=ink)
    sheet.save(root/'plate.png');sheets.append(sheet)
    print(f'04-L{level}: decoded {len(frames)} frames, terminal t={end}s, plate.png')
sheets[0].save(base/'dual-view-plates.pdf',save_all=True,append_images=sheets[1:],resolution=144)

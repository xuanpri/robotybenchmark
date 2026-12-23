"""Publish synchronized optical frames, verify every encoded frame, and assemble the bilingual evidence index."""
import argparse
import io
import json
import os
import re
import shutil
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'evidence'
META = {
 'oven': ('Oven Timing','Heat accumulation and surface browning','The chef turns from the oven to the pastry pass.','Select a mitt, return and retrieve the tray.'),
 'conveyor': ('Conveyor Sorting','Parcel transport and diverter occupancy','The operator faces the local diverter lever.','Arm a branch and actuate the diverter.'),
 'train': ('Train Transfer','Nonlinear approach, dwell and departure','The concourse faces away from the tracks.','Walk to the boarding platform and enter the stopped train.'),
 'dock': ('Tidal Dock','Water-level oscillation and deck pitch','The quay approach faces the rope rail.','Approach a gangway and cross when its edge aligns.'),
 'rotary': ('Rotary Assembly','Indexing carousel and spindle phase','The operator turns from the workpiece to the press controls.','Arm and cycle the appropriate press.'),
 'green': ('Greenhouse Irrigation','Branch accumulation and evaporation','The manifold faces away from the bed gauges.','Locate the valve and close it in the moisture band.'),
 'wheel': ('Ferris Wheel Boarding','Periodic cabin motion and turnstile phase','The admission queue turns away from the wheel.','Choose an entrance and board the marked cabin.'),
 'clean': ('Cleaning Robot','Reflected sweeps and occupied cart corridors','The carrier looks down while collecting the loaded cart.','Align the cart and push it through a clear lane.'),
 'fire': ('Fire Escape','Native grid fire spread and smoke transport','The agent turns away from the fires into the junction.','Select an exit and follow its native escape route.'),
 'ball': ('Hidden Ball Dynamics','Acceleration, impact and branch arrival','The receiving position faces away from the infeed.','Travel to the rail and slide the receiver to intercept.')
}
INK='#1d3d37'
MUTED='#526d62'
PAPER='#f6f4eb'
def font(size,kind='Sans'):
 return ImageFont.truetype('DejaVu'+kind+'.ttf',size)
def load(d,name):
 return json.loads((d/name).read_text())
def save(d,name,value):
 (d/name).write_text(json.dumps(value,ensure_ascii=False,indent=1)+'\n')
def landmarks(t):
 frames=t['trace']; commit=t['phases']['commit']
 before=[i for i,f in enumerate(frames) if f['tick']<=commit]
 assert all(frames[i]['limitedPixels'] is not None for i in before), 'Unmeasured precommitment frame'
 visible=[i for i in before if frames[i]['limitedPixels']>0]
 onset=max(visible,default=-1)+1
 valid=0<onset<=before[-1] and all(frames[i]['limitedPixels']==0 for i in before if i>=onset)
 # For a failed optical check, describe the planned transition explicitly on the plate.
 onset=onset if valid else round(t['phases']['hidden']*t['hz'])
 commit_frame=before[-1]
 chosen=[max(0,min(t['hz'],onset-1)),onset,commit_frame,(commit_frame+len(frames)-1)//2]
 return chosen,valid
def movie(d,t,marks,onset_ok,encoder):
 fps=t['hz']; trace=t['trace']; key=d.name
 cmd=[encoder,'-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1024x382','-r',str(fps),'-i','-','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(d/'dual-view.mp4')]
 title=font(14,'SansMono');hdr=font(15,'SansMono');p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 try:
  for i,s in enumerate(trace):
   im=Image.new('RGB',(1024,382),INK);draw=ImageDraw.Draw(im)
   draw.text((10,7),'FULL OBSERVATION',font=hdr,fill='#f0f4e8');draw.text((522,7),'LIMITED OBSERVATION',font=hdr,fill='#f0f4e8')
   with Image.open(d/'frames'/f'{i:04}.jpg') as pair:im.paste(pair,(0,30))
   phase='Visible evidence'
   if s['tick']>t['phases']['transition']:phase='Transition'
   if i>=marks[1]:phase='Hidden evolution' if onset_ok else 'Staged'
   if i==marks[2]:phase='Decision / commitment'
   if i>marks[2]:phase='Action execution'
   if i==len(trace)-1:phase='Terminal / '+t['outcome']
   draw.text((10,358),f'{META[t["id"]][0]}   /   L{t["level"]}      {s["seconds"]:05.2f} s      {phase}',font=title,fill='#f0f4e8')
   p.stdin.write(im.tobytes())
 finally:p.stdin.close()
 if p.wait():raise RuntimeError('FFmpeg failed for '+key)
 log=subprocess.run([encoder,'-v','error','-i',str(d/'dual-view.mp4'),'-map','0:v:0','-f','framemd5','-'],check=True,capture_output=True,text=True).stdout
 (d/'video.framemd5').write_text(log)
 assert len([l for l in log.splitlines() if l and not l.startswith('#')])==len(trace)
def plate(d,t,marks,ok,status):
 name,mechanism,occlusion,decision=META[t['id']]
 im=Image.new('RGB',(2220,1054),PAPER);g=ImageDraw.Draw(im)
 g.text((50,32),'OUT OF VIEW   /   OBSERVATION ATLAS',font=font(22,'SansMono'),fill=MUTED)
 g.text((50,71),f'{name}   ·   L{t["level"]}',font=font(57,'Serif'),fill=INK)
 g.text((1640,45),'EMBODIED V2    /    SEED 0',font=font(24,'SansMono'),fill=MUTED)
 g.line((50,159,2170,159),fill='#99aca0',width=2)
 labels=['T0   Visible evidence','T1   Occlusion onset' if ok else 'T1   Planned transition','T2   Hidden decision' if ok else 'T2   Decision','T3   Action execution']
 for col,i in enumerate(marks):
  x=54+col*537
  g.text((x,180),labels[col],font=font(24),fill=INK)
  g.text((x,217),f'{t["trace"][i]["seconds"]:.2f} s',font=font(23,'SansMono'),fill=MUTED)
  with Image.open(d/'frames'/f'{i:04}.jpg') as fr:
   assert fr.size==(1024,320)
   for row in [0,1]:im.paste(fr.crop((512*row,0,512*(row+1),320)),(x,282+row*357))
 for y,txt in [(253,'FULL OBSERVATION'),(610,'LIMITED OBSERVATION')]:
  g.text((54,y),txt,font=font(19,'SansMono'),fill=MUTED)
 g.text((54,973),mechanism+'   /   '+occlusion,font=font(22),fill=INK)
 g.text((54,1009),decision,font=font(22),fill=INK)
 g.text((1480,1009),status,font=font(19,'SansMono'),fill=MUTED)
 return im
def write_pdf(target,pages):
 # Keep only compressed JPEG pages in memory. The page box is in printer points.
 with target.with_suffix('.part').open('wb') as f:
  f.write(b'%PDF-1.4\n');offsets=[0]
  def obj(number,data):
   assert number==len(offsets);offsets.append(f.tell());f.write(f'{number} 0 obj\n'.encode()+data+b'\nendobj\n')
  def stream(prefix,b):
   return b'<< '+prefix+f' /Length {len(b)} >>\nstream\n'.encode()+b+b'\nendstream'
  obj(1,b'<< /Type /Catalog /Pages 2 0 R >>')
  children=' '.join(f'{3+i*3} 0 R' for i in range(len(pages)))
  obj(2,f'<< /Type /Pages /Count {len(pages)} /Kids [{children}] >>'.encode())
  for i,jpeg in enumerate(pages):
   p=3+i*3
   obj(p,f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 888 421.6] /Resources << /XObject << /Im {p+1} 0 R >> >> /Contents {p+2} 0 R >>'.encode())
   obj(p+1,stream(b'/Type /XObject /Subtype /Image /Width 2220 /Height 1054 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',jpeg))
   obj(p+2,stream(b'',b'q 888 0 0 421.6 0 0 cm /Im Do Q'))
  pos=f.tell();f.write(f'xref\n0 {len(offsets)}\n0000000000 65535 f \n'.encode())
  for offset in offsets[1:]:f.write(f'{offset:010d} 00000 n \n'.encode())
  f.write(f'trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{pos}\n%%EOF\n'.encode())
 target.with_suffix('.part').replace(target)
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--movies-only',action='store_true');parser.add_argument('keys',nargs='*')
 args=parser.parse_args();encoder=os.environ.get('FFMPEG') or shutil.which('ffmpeg')
 assert encoder,'Set FFMPEG to an FFmpeg executable with libx264'
 pages=[];index={}
 for family in META:
  for level in [1,2]:
   key=f'{family}-{level}'; d=BASE/key
   if args.keys and key not in args.keys:continue
   t=load(d,'trajectory.json'); marks,ok=landmarks(t)
   rec={'frames':marks,'seconds':[t['trace'][i]['seconds'] for i in marks],'onsetVerified':ok,'sourceDigest':t['digest']}
   if not (d/'video.json').exists() or load(d,'video.json')!=rec or not (d/'dual-view.mp4').exists():
    movie(d,t,marks,ok,encoder);save(d,'video.json',rec)
   index[key]=rec
   if not args.movies_only:
    v=load(d,'certification.json') if (d/'certification.json').exists() else None
    status=('VISUAL PASSED' if v['eligibility']=='VISUAL_VALIDATED' else 'VISUAL FAILED')+'   /   pair '+','.join(map(str,v['members'])) if v else 'VISUAL REVIEW PENDING'
    page=plate(d,t,marks,ok,status);encoded=io.BytesIO();page.save(encoded,format='JPEG',quality=94);pages.append(encoded.getvalue());page.close()
   print(key,rec['seconds'],ok,flush=True)
 if not args.movies_only:
  assert len(pages)==20
  target=BASE/'dual-view-task-plates.pdf'
  write_pdf(target,pages)
  assert len(re.findall(rb'/Type\s*/Page\b',target.read_bytes()))==20
  save(BASE,'landmarks.json',index)
if __name__=='__main__':main()

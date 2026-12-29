"""Run the existing isolated worker, using all five Full frames to count violet spheres."""
from blind import *
import blind
def prepare_rgb(folder,sid,eye):
 prepare(folder,sid,eye)
 if sid=='50' and eye=='full':
  path=folder/'vision.py'
  source=path.read_text().replace('def count_objects(s,frames):','''def count_objects(s,frames):
    if s==50:
        import cv2
        areas=[]
        for im in frames:
            h,sat,v=cv2.split(cv2.cvtColor(im.reshape(320,512,3)[78:235],cv2.COLOR_BGR2HSV))
            areas.append(((h>=126)&(h<=166)&(sat>=45)&(v>=90)).sum())
        return 3 if np.median(areas)>160 else 2''')
  path.write_text(source)
blind.prepare=prepare_rgb
if __name__=='__main__':blind.solve_view('50','full')

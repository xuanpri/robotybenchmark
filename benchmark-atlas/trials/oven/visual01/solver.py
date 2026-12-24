"""Fixed-camera RGB policy. Standard input contains only public observations."""
import sys,json,base64,io
from PIL import Image
import numpy as np

def decode(raw):
    return np.asarray(Image.open(io.BytesIO(base64.b64decode(raw))).convert('RGB'),dtype=float)

def color(patch):
    return float(np.median(patch[:,:,2]/np.maximum(patch[:,:,0],1)))

class Policy:
    def __init__(self,reference):
        self.gold=color(decode(reference)[57:87,64:186])
        self.values=[]
        self.observing=True

    def act(self,image,t,legal,previous,travel):
        im=decode(image)
        if t==0:
            # Warm wood occupies the lower left of the panoramic camera.
            self.full=im[245:305,20:120,0].mean()>145
        if previous=='prepare':
            self.observing=False
        measured=None
        if self.observing or self.full:
            boxes=[(211,165,10,2),(256,156,10,2)] if self.full else [(196,170,28,5),(311,165,24,5)]
            measured=[color(im[y-h:y+h,x-w:x+w]) for x,y,w,h in boxes]
            self.values.append((t,measured))
        pred=None
        if len(self.values)>=2:
            now,current=self.values[-1]
            times,values=zip(*[(u,v) for u,v in self.values if now-u<=3])
            speed=-np.polyfit(times,values,1)[0]
            pred=(now+(np.array(current)-self.gold)/np.maximum(speed,1e-6)).tolist()
        if len(legal)==1:
            action=legal[0]
        elif 'route0' in legal:
            action='route'+str(np.argmin(pred))
        else:
            take=next(a for a in legal if a.startswith('execute'))
            action=take if pred[int(take[-1])]-travel<=t+.5 else 'wait'
        return dict(action=action,measured=measured,predictedGold=pred,reference=self.gold,camera='full' if self.full else 'limited')

if __name__=='__main__':
    for line in sys.stdin:
        packet=json.loads(line)
        if packet['t']==0:
            policy=Policy(packet.pop('reference'))
        print(json.dumps(policy.act(**packet),allow_nan=False),flush=True)

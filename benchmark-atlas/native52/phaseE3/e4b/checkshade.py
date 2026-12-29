from shade import *
for u,r in read(H/'28-limited.json').items():
 _,g,i=u.split('-');w=read(H/'base/28/worlds.json')[g][int(i)]
 if w['p']:continue
 rgb=np.stack([cv2.imread(str(H/f'base/28/limited/{g}/{i}/{j}.png')).reshape(-1,3) for j in range(4)])
 h=estimate(r['n'],rgb);print(u,np.round(np.array(w['a'])[:,2]-h,4))

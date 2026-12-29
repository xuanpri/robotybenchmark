from fine import *
def variant(name,suffix,**kw):
 p=base/(name+suffix+'.json')
 config=json.loads((base/(name+'.json')).read_text())
 config.update(kw)
 p.write_text(json.dumps(config))
if len(sys.argv)==1:
 variant('422','warm')
 for n in '23':variant('35'+n,'far',h=.75)
 for j in range(1,5):
  variant('043',str(j),jj=j,idx=[x for x in json.loads((base/'043.json').read_text())['idx'] if 237<=x%512<=272])
  for n in '23':variant('38'+n,str(j),jj=j)
else:
 for name in sys.argv[1:]:
  p=Path('aux',name+'.npz');d=dict(np.load(p))
  for file in base.glob(name+'?*.json'):
   cfg=json.loads(file.read_text())
   suffix=file.stem[3:]
   data=np.memmap(base/(file.stem+'-0.bin'),dtype=np.uint8,mode='r',shape=(cfg['count']+1,len(cfg['idx']),3))
   d['alt'+suffix]=data;d['ids'+suffix]=np.array(cfg['idx'])
  np.savez_compressed(p.with_suffix('.tmp.npz'),**d);p.with_suffix('.tmp.npz').replace(p)

"""Bundle the two native camera frames per step into one offline review file."""
import base64
import json
from pathlib import Path
root=Path(__file__).resolve().parent
data=(root/'data.js').read_text()
episodes=json.loads(data.split('=',1)[1].rstrip(';'))
packed=[]
for ep in episodes:
    folder=root/'media'/ep['id']
    packed.append([base64.b64encode((folder/f'{i}.webp').read_bytes()).decode()
                   for i in range(len(ep['frames']))])
report=[{k:v for k,v in ep.items() if k!='frames'} for ep in episodes]
(root/'checks.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
html=(root/'viewer.html').read_text().replace('<script src="data.js"></script>',
     '<script>'+data+'const frames='+json.dumps(packed)+'</script>')
html=html.replace("'media/'+episodes[n].id+'/'+i+'.webp'", "'data:image/webp;base64,'+frames[n][i]")
(root/'preview.html').write_text(html)

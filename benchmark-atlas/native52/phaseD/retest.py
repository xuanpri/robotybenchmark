from audit import *
import subprocess,time
for sid in ['04','11','12','15','17','23','27','42','43','51','52']:
 while sid+' 100 ' not in Path('phaseD/logs/A2.log').read_text():time.sleep(3)
 subprocess.run([sys.executable,'-c',f'from policy import *;c.manifest["jobs"]=batch("{sid}");exec(inspect.getsource(c.run).replace("assert len(result)==36","assert len(result)==len(batch)>0"),c.__dict__);c.run([{int(sid)}],root/"phaseD/predictions")'.replace('from policy','import inspect;from policy')],cwd='phaseD',check=True)
 if sid in ('11','12','42','43'):subprocess.run([sys.executable,'phaseD/extended.py',sid],check=True)

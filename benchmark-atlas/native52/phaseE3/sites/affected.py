from common import *
affected=[r['id'] for r in rows(V.parent/'sites-pre-fix/archive.csv') if r['common_plan']!='[]' or r['common_time']!='[]' or r['id'] in revised]
if __name__=='__main__':print(*affected)

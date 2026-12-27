"""Desde la raíz, python3 scripts/revision/alta.py > /tmp/alta.sql. Vincular :email en el cliente SQL."""
import json,hashlib
from pathlib import Path
items=json.loads(Path('../Borrador-cursos/auditoria/alta_privada01.json').read_text())
assert len(items)==len({x['course']['slug'] for x in items})==26
data=[]
for x in items:
    c=x['course']
    assert c['source_root']==c['slug'] and c['access_mode']=='restricted'
    for path,h in x['recursos'].items():
        assert hashlib.sha256((Path('../diplomados')/path).read_bytes()).hexdigest()==h
    assert all(m['lesson']['is_required'] and m['lesson']['slug']=='recorrido-completo' for m in x['modules'])
    data.append(dict(slug=c['slug'],title=c['title'],description=c['description'],modules=[[m['slug'],m['title'],m['source_path'],m['position']] for m in x['modules']]))
print(Path(__file__).with_name('alta.sql').read_text().replace('__DATA__',json.dumps(data,ensure_ascii=False).replace("'","''")))

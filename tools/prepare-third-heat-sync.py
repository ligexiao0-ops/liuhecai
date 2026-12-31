"""Prepare append-only update using a validated public archive and actual captured observations. No write to remote."""
import argparse,json,urllib.request,sys
from pathlib import Path
from importlib.machinery import SourceFileLoader
from datetime import datetime,timezone
mod=SourceFileLoader('third_heat',str(Path(__file__).with_name('collect-third-heat178.py'))).load_module()
URL='https://raw.githubusercontent.com/ligexiao0-ops/liuhecai/master/third-heat-archive172.json'
p=argparse.ArgumentParser();p.add_argument('--captures',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--base',type=Path);a=p.parse_args()
data=json.loads(a.base.read_text() if a.base else urllib.request.urlopen(URL,timeout=30).read())
if data.get('schemaVersion')!=1 or not all(mod.valid(r) for r in data['records']):raise ValueError('base invalid')
baseline=len(data['records']);old=list(data['records'])
for f in sorted(a.captures.glob('S3-xa-*.json')):
 doc=json.loads(f.read_text());r=doc.get('record',doc) if isinstance(doc,dict) else None
 if not isinstance(r,dict) or not isinstance(r.get('numbers'),list) or r.get('source')!='S3' or r.get('lot')!='xa':continue
 if r.get('resultSeenAtCollection') is not False or r.get('url')!=mod.URL:raise ValueError('unverified observation '+f.name)
 if not mod.valid(r):raise ValueError('invalid record '+f.name)
 mod.merge(data,r)
if data['records'][:baseline]!=old:raise ValueError('history changed')
print(json.dumps({'prior':baseline,'new':len(data['records'])-baseline}))
if len(data['records'])>baseline:
 a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')

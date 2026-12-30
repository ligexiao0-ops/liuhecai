"""Public-source heat observations only. No predictions or account interaction."""
from datetime import datetime, date, time, timedelta, timezone
from pathlib import Path
import argparse, json, re, subprocess, tempfile, time as clock
TZ=timezone(timedelta(hours=8))
URL='https://yyaaff018899.49018899gg.app:8450/ok.html'
ARCHIVE='third-heat-archive172.json'
SLOTS=['19:00','19:30','20:00','20:30','21:00','21:30']
ROOT=Path(__file__).resolve().parents[1]
PENDING=Path('/tmp/s3-heat-observations')
WAVE={n:k for k,nums in {'红':[1,2,7,8,12,13,18,19,23,24,29,30,34,35,40,45,46],'蓝':[3,4,9,10,14,15,20,25,26,31,36,37,41,42,47,48],'绿':[5,6,11,16,17,21,22,27,28,32,33,38,39,43,44,49]}.items() for n in nums}
ELEMENT={n:k for k,nums in {'金':[4,5,12,13,26,27,34,35,42,43],'木':[8,9,16,17,24,25,38,39,46,47],'水':[1,14,15,22,23,30,31,44,45],'火':[2,3,10,11,18,19,32,33,40,41,48,49],'土':[6,7,20,21,28,29,36,37]}.items() for n in nums}
def valid(r):
 try:
  ns=r['numbers']
  return r['source']=='S3' and r['lot']=='xa' and isinstance(r['issue'],int) and len(ns)==49 and {x['n'] for x in ns}==set(range(1,50)) and all(type(x['money'])==int and x['money']>=0 for x in ns) and any(x['money'] for x in ns) and all(a['money']>=b['money'] for a,b in zip(ns,ns[1:])) and datetime.fromisoformat(r['capturedAt']).tzinfo is not None
 except (KeyError,TypeError,ValueError): return False
def key(r):return r['issue'],datetime.fromisoformat(r['capturedAt']).astimezone(timezone.utc).isoformat()
def sig(r):return [(x['n'],x['money']) for x in r['numbers']]
def merge(doc,rec):
 if doc.get('schemaVersion')!=1 or not all(valid(r) for r in doc.get('records',[])) or not valid(rec):raise ValueError('invalid archive or new record')
 for x in doc['records']:
  if key(x)==key(rec):
   if sig(x)!=sig(rec):raise ValueError('same-time conflicting source')
   return False
 doc['records'].append(rec);return True
def groupings(rows,day):
 # 2026 lunar horse mapping confirmed until 2027-02-05. Stop thereafter until mapping is explicitly verified.
 if not date(2026,2,17)<=day<date(2027,2,6):raise ValueError('annual zodiac/five-element map needs verification')
 total=sum(x['money'] for x in rows)
 fields=['大小','单双','合数单双','家野','生肖','波色','五行','尾数'];out={k:{} for k in fields}
 for x in rows:
  n,m=x['n'],x['money'];z='马蛇龙兔虎牛鼠猪狗鸡猴羊'[(n-1)%12]
  values=['小' if n<=24 else '大','单' if n%2 else '双','单' if (n//10+n%10)%2 else '双','家禽' if z in '牛马羊鸡狗猪' else '野兽',z,WAVE[n],ELEMENT[n],str(n%10)]
  for k,v in zip(fields,values):
   g=out[k].setdefault(v,{'count':0,'total':0});g['count']+=1;g['total']+=m
 for group in out.values():
  if sum(x['count'] for x in group.values())!=49 or sum(x['total'] for x in group.values())!=total:raise ValueError('group invariant')
  for g in group.values():g.update(share=round(g['total']/total*100,6),mean=round(g['total']/g['count'],3))
 return total,out
def parse(cap,at,slot,probe=False):
 m=re.fullmatch(r'特码热度排行榜\((20\d{5})期\)',cap['head'].replace(' ',''))
 if not m or cap.get('active')!='特码热度' or '新澳门六合彩' not in cap.get('pre',''):raise ValueError('source header or lottery mismatch')
 issue=int(m.group(1));p=issue%1000
 if issue//1000!=at.year or not 1<=p<=366:raise ValueError('source year/issue mismatch')
 pre=cap['pre'];last=re.search(r'(\d{1,3})期开\s*开奖记录',pre)
 if not last: raise ValueError('previous draw not visible')
 if (p>1 and int(last.group(1))!=p-1) or (p==1 and int(last.group(1)) not in (365,366)):raise ValueError('source draw header does not prove target is next issue')
 next_draw=re.search(r'新澳门第\d{1,3}期\s+\d{2,3}:\d{2}:\d{2}[\s\S]{0,200}?第(\d{1,3})期\s*:\s*(\d{1,2})月(\d{1,2})日',pre)
 if not next_draw or int(next_draw.group(1))!=p or (int(next_draw.group(2)),int(next_draw.group(3)))!=(at.month,at.day):raise ValueError('next draw date not independently confirmed')
 if not probe and (at.strftime('%H:%M')!=slot or slot not in SLOTS):raise ValueError('missed exact collection minute')
 rows=[]
 for i,(rank,num,amount) in enumerate(cap['rows'],1):
  if rank!=f'第{i}名' or not re.fullmatch(r'\d{1,2}',num) or not re.fullmatch(r'[\d,]+',amount):raise ValueError('malformed rank row')
  rows.append({'n':int(num),'money':int(amount.replace(',','')),'rank':i})
 rec={'lot':'xa','source':'S3','sourceName':'中彩网','issue':issue,'capturedAt':at.isoformat(timespec='seconds'),'capturePrecision':'second','pageClock':cap.get('clock'),'sourceUpdatedAt':None,'resultSeenAtCollection':False,'url':URL,'scheduledSlot':slot,'title':f'特码热度排行榜({issue}期)','numbers':rows,'note':'页面可见热度展示值，实际投注金额未经核验；页面时钟不是源更新时间。'}
 if not valid(rec):raise ValueError('incomplete 49 rows')
 rec['total'],rec['summary']=groupings(rows,at.date());return rec
def capture(slot,probe=False):
 from playwright.sync_api import sync_playwright
 with sync_playwright() as p:
  b=p.chromium.launch(channel='chrome',headless=True)
  try:
   page=b.new_page();response=page.goto(URL,wait_until='domcontentloaded',timeout=18000)
   if not response or response.status>=400:raise ValueError('source unavailable')
   page.locator('.cc-photo-title .cc-rank-red').wait_for(timeout=12000)
   page.locator('.cc-special-item').first.wait_for(timeout=12000)
   cap=page.evaluate("""()=>({head:document.querySelector('.cc-photo-title')?.innerText,clock:document.querySelector('.cc-photo-time')?.innerText,active:document.querySelector('.hot-buy-rank-random .filter-bar .tab.active')?.innerText,pre:document.body.innerText.slice(0,650),rows:[...document.querySelectorAll('.cc-special-item')].map(e=>[e.querySelector('.cc-special-rank')?.innerText,e.querySelector('.cc-special-ball')?.innerText,e.querySelector('.cc-special-amount')?.innerText])})""")
   if probe:
    h=re.fullmatch(r'特码热度排行榜\((20\d{5})期\)',str(cap.get('head','')).replace(' ',''));rows=cap.get('rows',[])
    if not h or cap.get('active')!='特码热度' or '新澳门六合彩' not in cap.get('pre','') or len(rows)!=49 or [x[0] for x in rows]!=[f'第{i}名' for i in range(1,50)] or {int(x[1]) for x in rows}!=set(range(1,50)) or not all(re.fullmatch(r'[\d,]+',x[2]) for x in rows):raise ValueError('probe did not obtain complete source ranking')
    return {'issue':int(h.group(1))}
   return parse(cap,datetime.now(TZ),slot)
  finally:b.close()
def sync(rec):
 # Scheduled runner's scoped repository token. Worktree is disposable; concurrent updates are merged afresh.
 for attempt in range(2):
  subprocess.run(['git','fetch','origin','master'],cwd=ROOT,check=True,timeout=30)
  with tempfile.TemporaryDirectory(prefix='s3-archive-') as td:
   w=Path(td)/'tree';subprocess.run(['git','worktree','add','--detach',str(w),'origin/master'],cwd=ROOT,check=True,timeout=30)
   try:
    f=w/ARCHIVE;doc=json.loads(f.read_text())
    if not merge(doc,rec):return
    f.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    subprocess.run(['git','add',ARCHIVE],cwd=w,check=True)
    changed=subprocess.check_output(['git','diff','--cached','--name-only'],cwd=w,text=True).splitlines()
    if changed!=[ARCHIVE]:raise ValueError('unexpected staged file')
    subprocess.run(['git','-c','user.name=github-actions[bot]','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com','commit','-m','data: append S3 '+rec['scheduledSlot']+' '+str(rec['issue'])],cwd=w,check=True,timeout=30)
    if subprocess.run(['git','push','origin','HEAD:master'],cwd=w,timeout=30).returncode==0:return
   finally:subprocess.run(['git','worktree','remove','--force',str(w)],cwd=ROOT,check=True,timeout=30)
 raise RuntimeError('archive push failed; raw artifact retained')
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--probe',action='store_true');args=ap.parse_args()
 PENDING.mkdir(exist_ok=True)
 if args.probe:
  rec=capture(None,True); print('read-only source probe verified 49 rows, exact issue',rec['issue']);return
 day=datetime.now(TZ).date();failed=[]
 for slot in SLOTS:
  target=datetime.combine(day,time.fromisoformat(slot),TZ)
  while datetime.now(TZ)<target:clock.sleep(min(20,max(0,(target-datetime.now(TZ)).total_seconds())))
  if datetime.now(TZ).strftime('%H:%M')!=slot:failed.append([slot,'missed']);continue
  try:
   rec=capture(slot);path=PENDING/(day.isoformat()+'-'+slot.replace(':','')+'.json');path.write_text(json.dumps(rec,ensure_ascii=False,indent=2)+'\n')
   print('saved exact raw observation',slot,rec['issue'],flush=True)
   try:sync(rec)
   except Exception as e:failed.append([slot,'saved, sync failed: '+str(e)[:180]])
  except Exception as e:failed.append([slot,'missing: '+str(e)[:180]])
  (PENDING/'status.json').write_text(json.dumps(failed,ensure_ascii=False))
 if failed:raise SystemExit('One or more collection slots incomplete; inspect status artifact')
if __name__=='__main__':main()

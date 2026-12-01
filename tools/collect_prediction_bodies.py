"""Public HTML only; exact requested period, no scripts, no TLS bypass."""
import unicodedata
from source_structured import parse_structured
import requests
import concurrent.futures
import subprocess
import argparse,datetime,hashlib,html,json,re,urllib.request,urllib.parse
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
SOURCES=[(r['name'],r['lot'],r['url']) for r in json.loads(re.search(r'const sources=(\[.*?\]);', (ROOT/'source-slots.js').read_text('utf-8'),re.S)[1])]

def read(url):
 r=requests.get(url,headers={'User-Agent':'Mozilla/5.0'},timeout=20)
 r.raise_for_status();r.encoding=r.apparent_encoding
 s=r.text
 if re.search(r'<title>\s*Security|安全验证|Access Denied',s,re.I):raise ValueError('Access check; no bypass')
 return s

def plain(s):
 s=re.sub(r'<!--.*?-->','',s,flags=re.S)
 s=re.sub(r'<(script|style)\b.*?</\1>','',s,flags=re.S|re.I)
 s=re.sub(r'<br\s*/?>|</(?:p|div|tr|h[1-6])>','\n',s,flags=re.I)
 return re.sub(r'[ \t]+',' ',html.unescape(re.sub('<[^>]*>','',s)))
def parse(s,url,lot,period):
 result=[];seen=set();kw=r'码|平特|复式|复试|三中|二中|3中|平码|中特|杀|肖|特|尾|头|波|五行|单双|大小|家禽|野兽'
 normalize=lambda v:unicodedata.normalize('NFKC',v).translate(str.maketrans('龍雞豬馬殺碼綠藍門頭數復開','龙鸡猪马杀码绿蓝门头数复开'))
 blocks=list(re.finditer(r'<tr\b.*?</tr>|<li\b.*?</li>',s,re.S|re.I))
 for bi,block in enumerate(blocks):
  raw=block[0];
  if re.search(r'<a\b',raw,re.I):continue # 栏目导航不是预测正文
  original=plain(raw).strip();
  if lot=='la' and re.search('新澳|新奥|新澳门',original):continue
  if lot=='xa' and re.search('老澳|老奥',original):continue
  t=normalize(original);m=re.match(r'(\d{2,4})期\s*[:：]?\s*(.*)',t,re.S)
  if not m or int(m[1])!=period or len(re.findall(r'\d{2,4}期',t))!=1:continue
  lines=[v.strip() for v in m[2].splitlines() if v.strip()]
  if not lines:continue
  # Numeric/animal-only following rows belong to this period until the next label.
  for follow in blocks[bi+1:bi+9]:
   extra=normalize(plain(follow[0])).strip()
   if not extra or re.search(r'\d{2,4}期',extra):break
   if not re.fullmatch(r'[鼠牛虎兔龙蛇马羊猴鸡狗猪0-9\s.,，、:：;；\[\]【】《》()（）+＋/|—_待更新中-]+',extra):break
   lines.append(extra);raw+='\n'+follow[0]
  original=plain(raw).strip()
  first=re.sub(r'^\(([一二三四五六七八九十]+)\)(?=肖)',r'\1',lines[0]);title=first
  bracket=re.search(r'[【\[]([^】\]]+)[】\]]',first)
  if bracket and re.search(kw,bracket[1]):title=bracket[1]
  else:title=re.split(r'[《【\[→:：]|(?:特开|开奖|开)\s*[:：（(]',first)[0].strip()
  if not re.search(kw,title):
   heading=[v for v in re.findall(r'【([^】]+)】',normalize(plain(s[:block.start()]))) if re.search(kw,v)]
   if not heading:continue
   title=heading[-1]
  # Keep forecasts beneath a result heading, but never the printed result itself.
  prediction=' '.join(re.sub(r'(?:特开|开奖|开)\s*[:：]?[^\n]*$','',line).strip() for line in lines).strip()
  if not prediction:continue
  key=title+'|'+prediction
  if key in seen:continue
  seen.add(key)
  game='z3' if re.search('三中三|3中3',title) else 'z3in2' if '三中二' in title else 'z2' if '二中二' in title else 'normal' if '平码' in title else 'lx' if '连肖' in title else 'pt' if '平特' in title else 'te'
  if '码' not in title:
   code_label=re.search(r'(\d+|[一二三四五六七八九十]+)码',prediction)
   if code_label and re.search('肖',title):title+='·'+code_label[0]
  value_text=re.sub(r'(?:\d+|[一二三四五六七八九十]+)\s*[码肖尾头波]','',prediction)
  nums=list(dict.fromkeys(int(n) for n in re.findall(r'(?<!\d)\d{1,2}(?!\d)',value_text) if 1<=int(n)<=49))
  zs=list(dict.fromkeys(re.findall('[鼠牛虎兔龙蛇马羊猴鸡狗猪]',prediction)))
  pending=bool(re.search(r'待.?更新|更新中|更.新.中',prediction)) or bool(re.search(r'00',value_text) and not nums and not zs)
  result.append({'lot':lot,'period':period,'title':title,'game':game,'action':'exclude' if '杀' in title else 'track','predictionText':prediction,'numbers':nums,'zodiacs':zs,'rawText':original,'rawHtml':raw,'struck':bool(re.search(r'<(?:strike|del|s)\b',raw,re.I)),'colors':list(dict.fromkeys(re.findall(r'color=["\x27]([^"\x27]+)',raw,re.I))),'url':url,'status':'pending' if pending else 'needs_review'})
 structured=parse_structured(s,url,lot,period)
 # A strict DOM adapter supersedes the generic interpretation of the same values.
 # In particular bare 复试 is a linked-zodiac group, not a special-number kill.
 result=[e for e in result if not any(
  e['url']==v['url'] and ((e['numbers'] and e['numbers']==v['numbers']) or
  (re.search(r'复[式试]',e['title']) and e['zodiacs']==v['zodiacs'] and v['game']=='lx'))
  for v in structured)]
 return structured+result

def main():
 a=argparse.ArgumentParser();g=a.add_mutually_exclusive_group(required=True);g.add_argument('--period',type=int);g.add_argument('--today',action='store_true');a.add_argument('--gc-period',type=int);args=a.parse_args();out=[]
 if args.today:
  now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8)))
  args.period=now.timetuple().tm_yday
  if args.gc_period is None:
   try:
    status=json.loads((ROOT/'automatic-sync-status.json').read_text('utf-8'))
    checked=datetime.datetime.fromisoformat(status['checkedAt'])
    if status['status']=='success' and datetime.timedelta(0)<=now-checked<=datetime.timedelta(days=3):
     last=status.get('sourceLatestPeriod') or max((int(issue)%1000 for issue in status['drawDates'] if int(issue)//1000==now.year),default=0)
     if last:args.gc_period=int(last)+1
   except (OSError,ValueError,TypeError,KeyError):
    pass
 for name,lot,url in SOURCES:
  target=args.gc_period if lot=='gc' else args.period
  row={'name':name,'lot':lot,'url':url,'period':target,'capturedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'entries':[],'errors':[]}
  try:
   if target is None:raise ValueError('缺少近期确认的港彩期号')
   s=read(url);pages={url:s}
   # Same-origin DOM frames contain actual forecast tables on several sources.
   for src in re.findall(r'<iframe\b[^>]*src=[\"\x27]([^\"\x27]+)',s,re.I)[:8]:
    u=urllib.parse.urljoin(url,html.unescape(src))
    if urllib.parse.urlparse(u).netloc==urllib.parse.urlparse(url).netloc:
     try:pages[u]=read(u)
     except Exception as e:row['errors'].append({'url':u,'error':str(e)})
   links=[];prefix={'xa':'ambbs','la':'lambbs','gc':'xgbbs'}[lot]
   for page_url,page_body in list(pages.items()):
    for href,label in re.findall(r'<a\b[^>]*href=["\x27]([^"\x27]+)["\x27][^>]*>(.*?)</a>',page_body,re.S|re.I):
     u=urllib.parse.urljoin(page_url,html.unescape(href).strip());label=plain(label)
     if urllib.parse.urlparse(u).netloc!=urllib.parse.urlparse(url).netloc or urllib.parse.urlparse(u).scheme not in ('http','https') or not re.search('码|平特|复式|复试|中|特|肖|杀|尾|头|波|五行|单双|大小|家禽|野兽',label) or not re.search(r'(?<!\d)0*'+str(target)+r'\s*期',label):continue
     # Standard three-lottery paths must match the selected source. Other current-period columns are allowed.
     if re.search('/(?:ambbs|lambbs|xgbbs)/',u) and '/'+prefix+'/' not in u:continue
     if lot=='la' and re.search('新澳|新奥',label) or lot=='xa' and re.search('老澳|老奥',label):continue
     if u not in links and len(links)<80:links.append(u)
   def fetch_page(u):
    try:return u,read(u),None
    except Exception as e:return u,None,str(e)
   with concurrent.futures.ThreadPoolExecutor(3) as executor:
    for u,body,err in executor.map(fetch_page,links):
     if err:row['errors'].append({'url':u,'error':err})
     else:pages[u]=body
   debug=ROOT/'tools/cloud-probe/pages';debug.mkdir(parents=True,exist_ok=True)
   for u,body in pages.items():
    key=hashlib.sha256(u.encode()).hexdigest()[:16]
    (debug/(key+'.json')).write_text(json.dumps({'url':u,'lot':lot,'html':body},ensure_ascii=False),encoding='utf-8')
    row['entries'].extend(parse(body,u,lot,target))
   if not row['entries']:raise ValueError('页面可访问，但未提取到目标期预测；保留旧快照，不用空结果覆盖')
   row['pageCount']=len(pages);row['status']='read';row['hash']=hashlib.sha256(json.dumps(row['entries'],ensure_ascii=False,sort_keys=True).encode()).hexdigest()
  except Exception as e:row['status']='failed';row['errors'].append({'url':url,'error':str(e)})
  out.append(row);print(name,row['status'],len(row['entries']),'entries',len(row['errors']),'errors',flush=True)
 dest=ROOT/'prediction-source-cache.json';history=ROOT/'tools/local-collector/data/source-history.jsonl';history.parent.mkdir(parents=True,exist_ok=True)
 old=json.loads(dest.read_text('utf-8')) if dest.exists() else {'sources':[]}
 stage=dest.with_suffix('.tmp')
 stage.write_text(json.dumps({'sources':out},ensure_ascii=False),encoding='utf-8')
 subprocess.run(['node',str(ROOT/'tools/filter-prediction-cache.js'),str(stage)],cwd=ROOT,check=True,timeout=90)
 out=json.loads(stage.read_text('utf-8'))['sources']
 by={r['url']:r for r in old['sources']}
 for row in out:
  prior=by.get(row['url'])
  if row['status']=='read' and not row['entries']:
   row['status']='failed'
   row['errors'].append({'url':row['url'],'error':'目标期正文未通过内容核验'})
  row['rawHash']=row.get('hash')
  if row['status']=='read' and (not prior or prior.get('rawHash',prior.get('hash'))!=row.get('rawHash',row.get('hash')) or prior.get('period')!=row['period']):
   with history.open('a',encoding='utf-8') as f:f.write(json.dumps(row,ensure_ascii=False)+'\n')
  if row['status']=='failed' and prior:
   if prior.get('entries'):
    row['attemptedPeriod']=row['period'];row['period']=prior['period']
    row.update(status='stale',entries=prior['entries'],lastAttemptAt=row['capturedAt'],capturedAt=prior['capturedAt'],hash=prior.get('hash'),rawHash=prior.get('rawHash',prior.get('hash')))
   else:row['previousSnapshot']={k:prior.get(k) for k in ('period','capturedAt','status')} # Never apply a different period.
 out.extend(r for r in old['sources'] if r['url'] not in {x['url'] for x in out})
 previous=[]
 old_snapshots=old['sources']+old.get('previous',[])
 for row in out:
  archive=[r for r in old_snapshots if r['url']==row['url'] and r.get('entries') and r['period']!=row['period']]
  if archive:previous.append(max(archive,key=lambda r:r.get('capturedAt') or ''))
 stage.write_text(json.dumps({'sources':out,'previous':previous},ensure_ascii=False,indent=2),encoding='utf-8')
 stage.replace(dest)
if __name__=='__main__':main()

"""Public HTML only; exact requested period, no scripts, no TLS bypass."""
import unicodedata
from source_structured import parse_structured
import requests
import concurrent.futures
import subprocess,os,shutil
import argparse,datetime,hashlib,html,json,re,urllib.parse
from pathlib import Path
from bs4 import BeautifulSoup
from tempfile import TemporaryDirectory

ROOT=Path(__file__).resolve().parents[1]
SLOTS=json.loads(re.search(r'const sources=(\[.*?\]);',(ROOT/'source-slots.js').read_text('utf-8'),re.S)[1])
# User-specified independent 30/30/36 sources for the new-Macau four-source audit.
# Same public HTTP access and no challenge/TLS bypass as the existing collector.
SLOTS.extend([
 {'id':'S1','name':'四站第一站30码','lot':'xa','url':'https://yyaall49041.4901884gg.app:8450/ok.html'},
 {'id':'S2','name':'四站第二站30码','lot':'xa','url':'https://zzyymm49304.4901995gg.app:8450/ok.html'},
 {'id':'S3','name':'四站第三站36码','lot':'xa','url':'https://yyaaff018899.49018899gg.app:8450/ok.html'},
])

def read(url):
 origin=url
 for _ in range(4):
  with requests.get(url,headers={'User-Agent':'Mozilla/5.0'},stream=True,timeout=(4,7),allow_redirects=False) as r:
   if r.is_redirect:
    url=same_origin(origin,r.headers.get('Location'))
    if not url:raise ValueError('正文跳转到未配置的来源')
    continue
   r.raise_for_status()
   body=bytearray()
   for chunk in r.iter_content(65536):
    body.extend(chunk)
    if len(body)>3000000:raise ValueError('公开网页超过读取上限')
  s=min((body.decode(e,'replace') for e in ('utf-8-sig','gb18030')),key=lambda s:s.count('\ufffd'))
  if re.search(r'<title[^>]*>\s*(?:Security|Access Denied|安全验证)|(?:cf-chl|challenge-platform)/',s,re.I):
   raise ValueError('来源返回访问验证页')
  return s
 raise ValueError('正文跳转次数过多')

def read_s4_windows(url):
 # Normal Windows HTTPS client only, for the exact public frame verified by the user.
 # Do not retry HTTP access denials, certificate failures, security pages or redirects.
 if os.name!='nt' or url!='https://kbqrgzhbxp.19333hi.app:2768/htm/':raise ValueError('未配置普通系统HTTPS读取方式')
 ps=shutil.which('pwsh')
 if not ps:raise ValueError('系统HTTPS客户端不可用')
 cmd="[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; $ProgressPreference='SilentlyContinue'; $ErrorActionPreference='Stop'; $r=Invoke-WebRequest -UseBasicParsing -Uri 'https://kbqrgzhbxp.19333hi.app:2768/htm/' -MaximumRedirection 0 -TimeoutSec 10; if($r.StatusCode -ne 200){throw 'HTTPS non-200'}; [Console]::Write($r.Content)"
 try:
  r=subprocess.run([ps,'-NoProfile','-NonInteractive','-Command',cmd],capture_output=True,timeout=15,check=True)
 except (OSError,subprocess.SubprocessError) as e:raise ValueError('正常系统HTTPS读取失败') from e
 if len(r.stdout)>3000000:raise ValueError('公开网页超过读取上限')
 t=r.stdout.decode('utf-8','strict')
 if re.search(r'<title[^>]*>\s*(?:Security|Access Denied|安全验证)|(?:cf-chl|challenge-platform)/',t,re.I):raise ValueError('来源返回访问验证页')
 return t

def plain(s):
 s=re.sub(r'<!--.*?-->','',s,flags=re.S)
 s=re.sub(r'<(script|style)\b.*?</\1>','',s,flags=re.S|re.I)
 s=re.sub(r'<br\s*/?>|</(?:p|div|tr|h[1-6])>','\n',s,flags=re.I)
 return re.sub(r'[ \t]+',' ',html.unescape(re.sub('<[^>]*>','',s)))
# Only inspect exact named public source. Match explicit period and explicit heading.
def s4_extra(s,url,lot,period):
 if lot!='xa' or urllib.parse.urlsplit(url).hostname!='kbqrgzhbxp.19333hi.app':return []
 soup=BeautifulSoup(s,'html.parser')
 for tag in soup(['script','style']):tag.decompose()
 def clean(t):return unicodedata.normalize('NFKC',t).translate(str.maketrans('劉機碼開釋訣','刘机码开释诀'))
 kind_rx=re.compile(r'(?P<five>[五5]不中)|(?P<riddle>刘伯温\s*(?:解\s*)?一句玄机|解一句玄机)')
 period_rx=re.compile(r'(?<!\d)(?:(20\d{2})[-年]?)?(\d{1,3})\s*期')
 out=[];seen=set()
 def text(n):return clean(n.get_text(' ',strip=True))
 def getkind(t):
  m=kind_rx.search(t)
  return m.lastgroup if m else None
 for node in soup.find_all(['tr','li','p','div']):
  if node.find(['tr','li','p','div']):continue
  t=text(node);ms=list(period_rx.finditer(t))
  if len(ms)!=1 or int(ms[0][2])!=period or node.find(['s','strike','del']):continue
  kind=getkind(t)
  if not kind:
   # Adjacent heading/list title in the same section, not a different period.
   for par in list(node.parents)[:4]:
    if par.name in ['body','html','[document]']:break
    if par is None:continue
    prev=node.find_previous(['h1','h2','h3','h4','h5','caption','legend'])
    candidates=[x for x in par.find_all(['h1','h2','h3','h4','h5','caption','legend'],recursive=False)]
    candidates+=par.find_all(class_=re.compile(r'(?:list-title|section-title|box-title)'),recursive=False)
    if prev and par in prev.parents:candidates.append(prev)
    kinds={getkind(text(x)) for x in candidates if getkind(text(x))}
    if len(kinds)==1:kind=next(iter(kinds));break
   if not kind:
    prev=node.find_previous_sibling()
    if prev and not period_rx.search(text(prev)) and len(text(prev))<=50:kind=getkind(text(prev))
  if not kind:continue
  # Preserve nearby explanatory lines only before another dated row or section heading.
  parts=[t]
  nxt=node.find_next_sibling()
  for _ in range(5):
   if not nxt:break
   nt=text(nxt)
   if period_rx.search(nt) or getkind(nt) or nxt.name in ['h1','h2','h3','h4','h5'] or len(nt)>600:break
   if nt and (kind=='riddle' and re.search(r'解[释析答]|玄机|诗|谜|提示|字|肖|尾|数',nt) or kind=='five' and re.fullmatch(r'[0-9\s.,，、:：【】\[\]()（）]+',nt)):parts.append(nt)
   else:break
   nxt=nxt.find_next_sibling()
  original='\n'.join(parts)
  payload=t[ms[0].end():].strip(' :：')
  # Sometimes the heading appears before the period, or is a separate heading.
  km=kind_rx.search(payload)
  if km and km.lastgroup==kind:payload=payload[km.end():].strip(' :：】]')
  if kind=='five':
   payload=' '.join([payload,*parts[1:]])
   payload=re.split(r'(?:特开|开奖|开出|结果|开)\s*[:：]',payload,maxsplit=1)[0]
   candidates=re.findall(r'[【\[〖(]([0-9\s.,，、]+)[】\]〗)]',payload)
   if not candidates:candidates=[payload.strip()]
   sets=[]
   for c in candidates:
    if not re.fullmatch(r'[0-9\s.,，、]+',c):continue
    ns=[int(x) for x in re.findall(r'(?<!\d)\d{1,2}(?!\d)',c)]
    if len(ns)==len(set(ns))==5 and all(1<=n<=49 for n in ns):sets.append(ns)
   if len(sets)!=1:continue
   val=sets[0];title='五不中'
  else:
   val='\n'.join([payload,*parts[1:]]).strip()
   if not val or len(val)>1000 or re.fullmatch(r'[?？0\s:：]+',val) or re.search(r'待.?更新|更新中',val):continue
   title='刘伯温解一句玄机'
  sig=(kind,json.dumps(val,ensure_ascii=False))
  if sig in seen:continue
  seen.add(sig)
  out.append({'lot':lot,'period':period,'title':title,'game':'source_extra','action':'track','predictionText':val if kind=='riddle' else ' '.join(map(str,val)),'numbers':val if kind=='five' else [],'zodiacs':[],'rawText':original,'rawHtml':str(node),'url':url,'status':'needs_review','struck':False,'colors':[],'extraEvidence':{'kind':kind,'values':val}})
 return out

# The user authorizes exactly these three S4 columns, XA only.
def s4_requested(s,url,lot,period):
 if lot!='xa' or url!='https://kbqrgzhbxp.19333hi.app:2768/htm/':return []
 doc=BeautifulSoup(s,'html.parser')
 clean=lambda t:unicodedata.normalize('NFKC',t)
 definitions={'z3in2':('不倒翁【平特3中2】','平特三中二','z3in2','track',3,49),'tail3':('状元郎【平特三连尾】','平特三连尾','pt','track',3,9),'five':('不倒翁【最准五不中】','五不中','source_extra','exclude',5,49)}
 grouped={k:[] for k in definitions}
 for heading in doc.select('.list-title'):
  title=clean(heading.get_text('',strip=True))
  kind=next((k for k,d in definitions.items() if title.startswith(d[0])),None)
  if not kind:continue
  label,game,action=definitions[kind][1:4]
  for row in heading.parent.find_all('li'):
   original=clean(row.get_text(' ',strip=True))
   m=re.match(r'^\s*(\d{1,3})期\s*[:：]',original)
   if not m or int(m[1])!=period or row.find(['s','strike','del']):continue
   payload=original[m.end():]
   prediction=re.split(r'(?:特开|开奖|开出|结果|开)\s*[:：]',payload,maxsplit=1)[0].strip()
   groups=[]
   for b in re.findall(r'【([^】]+)】',prediction):
    b=b.strip()
    if kind=='tail3':b=re.sub(r'尾$','',b)
    if not re.fullmatch(r'[0-9\s.,，、]+',b):continue
    nums=[int(n) for n in re.findall(r'(?<!\d)\d{1,2}(?!\d)',b)]
    if not nums or len(nums)!=len(set(nums)):continue
    if kind=='tail3':
     if not 3<=len(nums)<=10 or not all(0<=n<=9 for n in nums):continue
    elif len(nums)!=definitions[kind][4] or not all(1<=n<=49 for n in nums):continue
    groups.append(nums)
   if len(groups)!=(6 if kind=='z3in2' else 1):continue
   if len({tuple(sorted(g)) for g in groups})!=len(groups):continue
   e={'lot':lot,'period':period,'title':label,'game':game,'action':action,
      'predictionText':' '.join('【'+' '.join(str(n).zfill(2) if kind!='tail3' else str(n) for n in g)+'】' for g in groups),
      'numbers':list(dict.fromkeys(n for g in groups for n in g)) if kind!='tail3' else [],
      'zodiacs':[],'rawText':title+'\n'+original,'rawHtml':str(row),'url':url,
      'status':'needs_review','struck':False,'colors':[],
      'extraEvidence':{'kind':kind,'values':groups[0]} if kind=='five' else {'kind':kind,'groups':groups}}
   grouped[kind].append(e)
 return [items[0] for items in grouped.values() if len(items)==1]

def parse(s,url,lot,period):
 if urllib.parse.urlsplit(url).hostname=='kbqrgzhbxp.19333hi.app':return s4_requested(s,url,lot,period)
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
 return s4_extra(s,url,lot,period)+structured+result

BODY_PATHS={'F':'/htm/','G':'/zhuyea/','I':'/1479zhuyea/','J':'/index888.html'}
WORDS=re.compile(r'码|平特|复式|复试|中|特|肖|杀|尾|头|波|五行|单双|大小|家禽|野兽|刘伯温|玄机|攻略')
LOT_PATH={'xa':'ambbs','la':'lambbs','gc':'xgbbs'}

def same_origin(base,href):
 if not href or re.search(r'\s',href.strip()):return None
 try:
  u=urllib.parse.urlsplit(urllib.parse.urljoin(base,html.unescape(href.strip())))
  b=urllib.parse.urlsplit(base)
  if u.scheme=='https' and u.netloc.lower()==b.netloc.lower() and not u.username and not u.password:
   return u._replace(fragment='').geturl()
 except ValueError:pass
 return None

def discover(pages,lot,target):
 current=re.compile(r'(?<!\d)0*'+str(target)+r'\s*期')
 groups=[[],[]];requested=[]
 for page_url,body in pages.items():
  doc=BeautifulSoup(body,'html.parser')
  for link in doc.find_all('a',href=True):
   u=same_origin(page_url,link['href'])
   if not u or u in pages:continue
   label=norm_label(link.get_text(' ',strip=True))
   if not WORDS.search(label):continue
   path=urllib.parse.urlsplit(u).path
   if re.search(r'/(?:ambbs|lambbs|xgbbs)/',path) and '/'+LOT_PATH[lot]+'/' not in path:continue
   if lot=='la' and re.search('新澳|新澳门|新奥',label) or lot=='xa' and re.search('老澳|老澳门|老奥',label):continue
   if urllib.parse.urlsplit(page_url).hostname=='kbqrgzhbxp.19333hi.app' and re.search(r'[五5]不中|刘伯温|解一句玄机',label) and (current.search(label) or not re.search(r'(?<!\d)\d+\s*期',label)):requested.append(u)
   if current.search(label):groups[0].append(u)
   elif not re.search(r'(?<!\d)\d+\s*期',label) and re.search(r'/(?:'+LOT_PATH[lot]+r'|bbs|ziliao|xgziliao)/',path):
    groups[1].append(u)
 return list(dict.fromkeys(requested+groups[0]+groups[1]))

def norm_label(s):
 return unicodedata.normalize('NFKC',s).translate(str.maketrans('龍雞豬馬殺碼綠藍門頭數復開','龙鸡猪马杀码绿蓝门头数复开'))

def collect_source(slot,target,live=False):
 name,lot,url=slot['name'],slot['lot'],slot['url']
 row={'name':name,'lot':lot,'url':url,'period':target,'capturedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'entries':[],'errors':[]}
 pages={}
 def add(u):
  try:pages[u]=read(u)
  except requests.exceptions.SSLError as e:
   # Only retry a connection EOF using the OS's normal TLS client; not a certificate failure or access refusal.
   if slot['id']=='F' and 'UNEXPECTED_EOF_WHILE_READING' in str(e) and os.name=='nt':
    try:pages[u]=read_s4_windows(u)
    except (ValueError,UnicodeError) as x:row['errors'].append({'url':u,'error':str(x)[:200]})
   else:row['errors'].append({'url':u,'error':str(e)[:200]})
  except (ValueError,requests.RequestException) as e:row['errors'].append({'url':u,'error':str(e)[:200]})
 try:
  if target is None:raise ValueError('缺少近期确认的港彩期号')
  body_path=BODY_PATHS.get(slot['id'])
  entry=same_origin(url,body_path) if body_path else url
  add(entry)
  if not pages:raise ValueError('未取得公开正文页面')
  row['resolvedUrl']=entry
  if slot['id']=='F':
   row['entries']=s4_requested(pages[entry],entry,lot,target)
   row['pageCount']=1
   if not row['entries']:raise ValueError('指定三栏未取得可靠目标期正文')
   row['status']='read'
   row['hash']=hashlib.sha256(json.dumps(row['entries'],ensure_ascii=False,sort_keys=True).encode()).hexdigest()
   row['capturedAt']=datetime.datetime.now(datetime.timezone.utc).isoformat()
   return row
  for _ in range(2):
   frames={}
   for u,s in list(pages.items()):
    doc=BeautifulSoup(s,'html.parser')
    for frame in doc.find_all('iframe'):
     f=same_origin(u,frame.get('src') or frame.get('data-src'))
     if f and f not in pages:frames[f]=None
   if not frames:break
   for f in list(frames)[:(5 if live else 12)]:add(f)
  links=discover(pages,lot,target)[:(16 if live else 64)]
  def fetch_page(u):
   try:return u,read(u),None
   except (ValueError,requests.RequestException) as e:return u,None,str(e)[:200]
  with concurrent.futures.ThreadPoolExecutor(4 if live else 3) as executor:
   for u,content,err in executor.map(fetch_page,links):
    if err:row['errors'].append({'url':u,'error':err})
    else:pages[u]=content
  for u,body in pages.items():row['entries'].extend(parse(body,u,lot,target))
  row['pageCount']=len(pages)
  if not row['entries']:raise ValueError('可访问页面未解析出目标期正文')
  row['status']='read'
  row['hash']=hashlib.sha256(json.dumps(row['entries'],ensure_ascii=False,sort_keys=True).encode()).hexdigest()
 except ValueError as e:
  row['status']='failed'
  row['errors'].append({'url':row.get('resolvedUrl',url),'error':str(e)})
 row['capturedAt']=datetime.datetime.now(datetime.timezone.utc).isoformat()
 return row

def validate(rows,stage):
 stage.write_text(json.dumps({'sources':rows},ensure_ascii=False),encoding='utf-8')
 subprocess.run(['node',str(ROOT/'tools/filter-prediction-cache.js'),str(stage)],cwd=ROOT,check=True,timeout=20,stdout=subprocess.DEVNULL)
 out=json.loads(stage.read_text('utf-8'))['sources']
 for row in out:
  if row['status']=='read' and not row['entries']:
   row['status']='failed'
   row['errors'].append({'url':row['url'],'error':'目标期正文未通过内容核验'})
  for entry in row['entries']:
   entry.pop('rawHtml',None)
   entry['rawText']=entry.get('rawText','')[:1500]
 return out

def main():
 a=argparse.ArgumentParser();g=a.add_mutually_exclusive_group(required=True);g.add_argument('--period',type=int);g.add_argument('--today',action='store_true');a.add_argument('--gc-period',type=int);a.add_argument('--one',choices=[s['id'] for s in SLOTS]);args=a.parse_args();out=[]
 if args.today:
  now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8)))
  args.period=now.timetuple().tm_yday
  if args.gc_period is None:
   try:
    status=json.loads((ROOT/'automatic-sync-status.json').read_text('utf-8'))
    checked=datetime.datetime.fromisoformat(status['checkedAt'])
    if status['status']=='success' and datetime.timedelta(0)<=now-checked<=datetime.timedelta(days=3):
     known=max((int(issue)%1000 for issue in status['drawDates'] if int(issue)//1000==now.year),default=0)
     last=max(int(status.get('sourceLatestPeriod') or 0),known)
     if last:args.gc_period=int(last)+1
   except (OSError,ValueError,TypeError,KeyError):
    pass
 if args.one:
  slot=next(s for s in SLOTS if s['id']==args.one)
  with TemporaryDirectory() as temp:
   row=validate([collect_source(slot,args.period,live=True)],Path(temp)/'one.json')[0]
  print(json.dumps(row,ensure_ascii=True))
  return
 for slot in SLOTS:
  target=args.gc_period if slot['lot']=='gc' else args.period
  row=collect_source(slot,target)
  out.append(row)
  print(slot['id'],row['status'],len(row['entries']),'entries',len(row['errors']),'errors',flush=True)
 dest=ROOT/'prediction-source-cache.json';history=ROOT/'tools/local-collector/data/source-history.jsonl';history.parent.mkdir(parents=True,exist_ok=True)
 old=json.loads(dest.read_text('utf-8')) if dest.exists() else {'sources':[]}
 stage=dest.with_suffix('.tmp')
 out=validate(out,stage)
 by={r['url']:r for r in old['sources']}
 for row in out:
  prior=by.get(row['url'])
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
 # Retain verified source columns across all future cache rotations. Do not overwrite on a failed archive merge.
 subprocess.run(['node',str(ROOT/'tools/merge-four-source166.cjs'),str(stage),str(dest)],cwd=ROOT,check=True,timeout=30)
 stage.replace(dest)
if __name__=='__main__':main()

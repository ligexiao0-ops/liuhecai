"""Append only verified completed old-Macau results captured from two public history views."""
import argparse,json,re,urllib.request
from datetime import date,datetime,timedelta,timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
TZ=timezone(timedelta(hours=8))
SOURCES={'https://yyaall49041.4901884gg.app:8450/trend?type=3','https://zzyymm49304.4901995gg.app:8450/trend?type=3','https://yyaaff018899.49018899gg.app:8450/trend?type=3'}
def record_date(r):
 s=r['date'];d=date.fromisoformat('2026-'+s.replace('/','-') if len(s)==5 else s.replace('/','-'))
 p=int(r['period'])
 if p<1000 and d.year!=2026 or p>=1000 and p//1000!=d.year or not 1<=p%1000<=366:raise ValueError('year/period mismatch')
 return d
def sig(r):
 ns=[r[f'n{i}'] for i in range(1,7)]+[r['t']]
 if r['lot_type']!='la' or len(set(ns))!=7 or any(type(n)!=int or not 1<=n<=49 for n in ns):raise ValueError('invalid Old Macau record')
 return (int(r['period']),record_date(r),*ns)
def parse(raw):
 if not raw.get('active') or any(x!='澳门彩' for x in raw['active']) or not raw.get('sort') or any(x is not False for x in raw['sort']):raise ValueError('wrong lottery or sorted order')
 out={}
 for x in raw['rows']:
  d=date.fromisoformat(x['date']);m=re.fullmatch(r'(\d{1,3})期',x['period']);balls=x['balls']
  if not m or not 1<=int(m[1])<=366 or len(balls)!=8 or balls[6]!='+' or any(not re.fullmatch(r'\d{1,2}',str(n)) for i,n in enumerate(balls) if i!=6):raise ValueError('bad source row')
  p=int(m[1]) if d.year==2026 else d.year*1000+int(m[1]);ns=[int(n) for i,n in enumerate(balls) if i!=6];r={'lot_type':'la','period':p,'date':d.strftime('%m/%d') if d.year==2026 else d.isoformat(),**{f'n{i+1}':n for i,n in enumerate(ns[:6])},'t':ns[6]}
  sig(r)
  if p in out and sig(out[p])!=sig(r):raise ValueError('duplicate conflict')
  out[p]=r
 if not out:raise ValueError('empty source')
 return out
def plan(sources,existing,today):
 if not existing:raise ValueError('no database anchor')
 by={int(r['period']):r for r in existing};common=set.intersection(*(set(r) for r in sources.values()))
 # Compare every overlapping row, not just one latest draw.
 for p in sorted(set.union(*(set(s) for s in sources.values()))):
  variants={sig(s[p]) for s in sources.values() if p in s}
  if len(variants)>1:raise ValueError('source conflict '+str(p))
  if p in by and sig(by[p]) not in variants:raise ValueError('database conflict '+str(p))
 if max(by) not in common:raise ValueError('missing common anchor')
 candidates=[]
 for p in sorted(set.union(*(set(s) for s in sources.values()))-set(by)):
  if p<max(by):continue
  if p not in common:raise ValueError('missing cross-check '+str(p))
  r=next(iter(sources.values()))[p];previous=by[max(by)];d=record_date(r);pd=record_date(previous)
  if d>today or d!=pd+timedelta(days=1) or (d.year==pd.year and p%1000!=previous['period']%1000+1) or (d.year!=pd.year and p%1000!=1):raise ValueError('period/date gap '+str(p))
  if sorted(sig(r)[2:8])==sorted(sig(previous)[2:8]) and r['t']==previous['t']:raise ValueError('repeated draw requires review')
  candidates.append(r);by[p]=r
 return candidates
def request(url,headers,method='GET',payload=None):
 req=urllib.request.Request(url,method=method,data=None if payload is None else json.dumps(payload).encode(),headers=headers)
 with urllib.request.urlopen(req,timeout=30) as resp:
  body=resp.read();return json.loads(body) if body else None
def main():
 p=argparse.ArgumentParser();p.add_argument('capture',type=Path);p.add_argument('--write',action='store_true');a=p.parse_args()
 raw=json.loads(a.capture.read_text());at=datetime.fromisoformat(raw['observedAt'])
 if at.tzinfo is None:raise ValueError('missing observation timezone')
 source={url:parse(v) for url,v in raw['sources'].items()}
 if len(source)<2 or not set(source).issubset(SOURCES):raise ValueError('need two approved sources')
 h=(ROOT/'index.html').read_text();base=re.search(r"const SUPABASE_URL='([^']+)'",h)[1];token=re.search(r"const SUPABASE_KEY='([^']+)'",h)[1];ep=base+'/rest/v1/lottery_records';headers={'apikey':token,'Authorization':'Bearer '+token,'Content-Type':'application/json'}
 q='?select=lot_type,period,date,n1,n2,n3,n4,n5,n6,t&lot_type=eq.la&order=period.desc&limit=100'
 old=request(ep+q,headers);adds=plan(source,old,at.astimezone(TZ).date())
 for r in adds:
  print('eligible',json.dumps(r,ensure_ascii=False),flush=True)
  if a.write:
   request(ep+'?on_conflict=lot_type,period',{**headers,'Prefer':'resolution=ignore-duplicates,return=representation'},'POST',[r])
   got=[x for x in request(ep+q,headers) if x['period']==r['period']]
   if len(got)!=1 or sig(got[0])!=sig(r):raise ValueError('write verification failed')
   print('verified',r['period'],flush=True)
 print('latest',max((r['period'] for r in old+adds)))
if __name__=='__main__':main()

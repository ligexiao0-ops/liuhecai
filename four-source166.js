(function(root){'use strict';
const C=root.DrawCalendar160||(typeof require==='function'?require('./draw-calendar160'):null);
const S={
 S1:{label:'第一站 · 聚宝盆30码',url:'https://yyaall49041.4901884gg.app:8450/ok.html',size:30},
 S2:{label:'第二站 · 慈善网30码',url:'https://zzyymm49304.4901995gg.app:8450/ok.html',size:30},
 S3:{label:'第三站 · 中彩网36码／单双八肖',url:'https://yyaaff018899.49018899gg.app:8450/ok.html',size:36},
 S4:{label:'第四站 · 三中二／三连尾／五不中',url:'https://kbqrgzhbxp.19333hi.app:2768/index.html'}
};
const defs={pool:{label:'特码号码范围',kind:'number',special:true},zodiac8:{label:'单双四肖（八肖）',kind:'text',valid:'鼠牛虎兔龙蛇马羊猴鸡狗猪',special:true},size:{label:'大小',kind:'text',valid:'大小'},parity:{label:'单双',kind:'text',valid:'单双'},sumParity:{label:'合数单双',kind:'text',valid:'单双'},wave:{label:'波色',kind:'text',valid:'红蓝绿'},element:{label:'五行',kind:'text',valid:'金木水火土'},zodiac:{label:'生肖',kind:'text',valid:'鼠牛虎兔龙蛇马羊猴鸡狗猪'},tail:{label:'尾数',kind:'digit',max:9},head:{label:'头数',kind:'digit',max:4},family:{label:'家野',kind:'text',valid:'家野'},z3in2:{label:'平特三中二',kind:'number',group:true},tail3:{label:'平特三连尾',kind:'digit',max:9,group:true},lx3:{label:'三连肖',kind:'text',valid:'鼠牛虎兔龙蛇马羊猴鸡狗猪',group:true},fiveNo:{label:'五不中',kind:'number'},riddle:{label:'刘伯温解一句玄机',kind:'note'},note:{label:'组合提示原文',kind:'note'}};
const uniq=a=>[...new Set(a)],fmt=x=>typeof x==='number'?String(x).padStart(2,'0'):String(x),trim=s=>String(s||'').trim();
function normalize(s){return String(s||'').normalize('NFKC').replace(/[龍馬雞豬殺碼綠藍頭數複復連平特]/g,c=>({'龍':'龙','馬':'马','雞':'鸡','豬':'猪','殺':'杀','碼':'码','綠':'绿','藍':'蓝','頭':'头','數':'数','複':'复','復':'复','連':'连'}[c]||c));}
function classify(label,source){let l=normalize(label).replace(/\s/g,'');if(l.length>80)return null;
 if(source==='S3'&&/单双(?:各)?(?:四|4|八|8|⑧)肖|(?:八|8|⑧)肖中特/.test(l))return {key:'zodiac8',action:'track'};
 if(source==='S4'&&/[五5]不中/.test(l))return {key:'fiveNo',action:'exclude'};
 if(source==='S4'&&/刘伯温|解一句玄机/.test(l))return {key:'riddle',action:'track'};
 if(/组合提示|原图提示|原文备注/.test(l))return {key:'note',action:'track'};
 const g=/三中二|3中2/.test(l)?'z3in2':/三连尾|3连尾/.test(l)?'tail3':/三连肖|3连肖|复式连肖/.test(l)?'lx3':null;
 if(g)return source==='S4'||source==='S2'&&g==='lx3'?{key:g,action:'track'}:null;
 if(/(?:30|三十|36|三十六)码/.test(l)&&!/(杀|排除|正码|平码)/.test(l)){const size=/(?:36|三十六)码/.test(l)?36:30;return S[source]?.size===size?{key:'pool',action:'track'}:null}
 if(/正码|平码|连肖|二中二|三中三|平特/.test(l))return null;
 const action=/杀|排除|剔除/.test(l)?'exclude':'track';
 const key=/合数|合单|合双/.test(l)?'sumParity':/大小|大数|小数/.test(l)?'size':/单双|单数|双数/.test(l)?'parity':/波色|[一二三两\d]波|杀波|杀[红蓝绿]波/.test(l)?'wave':/五行|[一二三四\d]行|杀行/.test(l)?'element':/生肖|[一二三四五六七八九两\d]肖|杀肖/.test(l)?'zodiac':/尾数|尾|杀尾/.test(l)?'tail':/头数|头/.test(l)?'head':/家野|家禽|野兽/.test(l)?'family':null;
 return key?{key,action}:null;
}
function labelClean(s){return normalize(s).replace(/[【】\[\]《》]/g,'').trim().slice(0,80);}
function values(key,body){const def=defs[key];let s=normalize(body).replace(/(?:特开|开奖结果|开奖|开出|开码)\s*[:：]?[^\n]*$/,'').replace(/(?:第\s*)?\d{1,2}\s*组\s*[:：.)、]?\s*/,'').trim();
 if(!s)return [];
 if(def.kind==='note')return [s.slice(0,key==='riddle'?1000:160)];
 if(def.kind==='number'){
  // Ranges, glued digit strings and narrative text are not valid number pools.
  if(/\d\s*[-—~至]\s*\d|\d{3,}/.test(s))return [];
  const raw=s.match(/\d{1,2}/g)||[];
  const residue=s.replace(/\d{1,2}/g,'').replace(/[\s,，、.;；:：()（）\[\]【】]/g,'');
  if(residue||!raw.length)return [];
  const n=raw.map(Number);return n.every(v=>v>=1&&v<=49)?n:[];
 }
 if(def.kind==='digit'){
  const q=s.replace(/[尾头数\s,，、.;；:：()（）\[\]【】]/g,'');
  if(!/^\d+$/.test(q))return [];const n=q.split('').map(Number);return n.every(v=>v<=def.max)?n:[];
 }
 if(key==='family')s=s.replace(/家禽/g,'家').replace(/野兽/g,'野');
 if(key==='sumParity')s=s.replace(/合数/g,'').replace(/合/g,'');
 if(key==='wave')s=s.replace(/波/g,'');
 if(key==='parity'||key==='size')s=s.replace(/数/g,'');
 s=s.replace(/[\s,，、.;；:：()（）\[\]【】]/g,'');
 return s&&[...s].every(v=>def.valid.includes(v))?[...s]:[];
}
function canonicalField(f,source){const d=defs[f.key];if(!d||!Array.isArray(f.groups)||!f.groups.length||f.groups.length>20||typeof f.label!=='string'||!f.label.trim()||f.label.length>80)throw Error('栏目格式有误');
 if((d.group||['fiveNo','riddle'].includes(f.key))&&source!=='S4'&&!(source==='S2'&&f.key==='lx3')||f.key==='pool'&&!S[source]?.size||f.key==='zodiac8'&&source!=='S3')throw Error('该栏目与来源不一致');
 const groups=f.groups.map(raw=>{
  if(!Array.isArray(raw)||!raw.length||raw.length>49)throw Error('空白或过长的栏目');
  let a=raw.map(v=>['text','note'].includes(d.kind)?String(v):Number(v));
  if(a.some(v=>d.kind==='note'?!v.trim()||v.length>(f.key==='riddle'?1000:160):d.kind==='text'?v.length!==1||!d.valid.includes(v):!Number.isInteger(v)||v<(d.kind==='digit'?0:1)||v>(d.kind==='digit'?d.max:49)))throw Error('栏目值无效');
  if(d.group&&(f.key==='tail3'?(a.length<3||a.length>10||uniq(a).length!==a.length):(a.length!==3||uniq(a).length!==3)))throw Error('组合必须保持原分组；三中二／三连肖为3个不同值，三连尾可为3至10个不同尾数');
  return a;
 });
 if(f.key==='fiveNo'&&(groups.length!==1||groups[0].length!==5||uniq(groups[0]).length!==5))throw Error('五不中必须为5个不同号码');
 if(f.key==='riddle'&&(groups.length!==1||groups[0].length!==1))throw Error('玄机须保留一份原文');
 if(f.key==='zodiac8'&&(groups.length!==2||groups.some(g=>g.length!==4||uniq(g).length!==4)||uniq(groups.flat()).length!==8))throw Error('八肖必须保留单肖4个、双肖4个，合计8个不同生肖');
 if(!d.group&&f.key!=='zodiac8'&&groups.length!==1)throw Error('一个属性栏只能有一份值');
 const warnings=[];
 if(f.key==='pool'&&(groups[0].length!==S[source].size||uniq(groups[0]).length!==S[source].size))warnings.push('原栏'+groups[0].length+'项、去重'+uniq(groups[0]).length+'项，应为'+S[source].size+'码，不参加三网交集');
 if(['z3in2','lx3'].includes(f.key)&&!(f.key==='lx3'&&source==='S2'?[4,6].includes(groups.length):groups.length===6))warnings.push('实际识别'+groups.length+'组，与原栏已核验组数不符；仅逐组核对');
 if(d.group&&new Set(groups.map(g=>JSON.stringify(g.slice().sort()))).size!==groups.length)warnings.push('存在重复组合，逐组保留，统计注明');
 return {key:f.key,label:f.key==='pool'?S[source].size+'码':f.key==='zodiac8'?defs.zodiac8.label:f.key==='lx3'&&source==='S2'?'复式连肖／三连肖':labelClean(f.label),action:f.key==='pool'||f.key==='zodiac8'?'track':f.action==='exclude'?'exclude':'track',groups,warnings};
}
function parse(text,source,issue){if(!S[source]||!C.validIssue(issue))throw Error('请指定来源及完整期号');
 const target=Number(issue)%1000,y=Math.floor(issue/1000),lines=normalize(text).split(/\r?\n/),fields=[],warnings=[];let found=false,current=null,activeIssue=null,heading=null;
 function push(){if(!current)return;try{if(current.groups.length)fields.push(canonicalField(current,source));else warnings.push(current.label+'没有可靠值');}catch(e){warnings.push(current.label+'：'+e.message);}current=null;}
 function append(body){if(!current)return;const d=defs[current.key];if(current.key==='zodiac8'){const m=normalize(body).match(/单\s*(?:肖)?\s*[:：]\s*([鼠牛虎兔龙蛇马羊猴鸡狗猪\s、]+?)\s*双\s*(?:肖)?\s*[:：]\s*([鼠牛虎兔龙蛇马羊猴鸡狗猪\s、]+)(?:$|开[:：])/);if(m)current.groups=[values('zodiac8',m[1]),values('zodiac8',m[2])];else warnings.push('八肖正文未完整识别，须同时含单肖4个与双肖4个');return;}if(d.group){let parts=body.split(/[;；]/).map(trim).filter(Boolean);
  // Explicit [x x x] brackets delimit separate groups; no splitting a glued list by assumed counts.
  const bracket=[...body.matchAll(/[【\[(]([^】\])]+)[】\])]/g)];if(bracket.length>1)parts=bracket.map(x=>x[1]);
  for(const p of parts){const a=values(current.key,p);if((current.key==='tail3'?a.length>=3&&a.length<=10&&uniq(a).length===a.length:a.length===3&&uniq(a).length===3))current.groups.push(a);else if(p.trim())warnings.push(current.label+'有一组未可靠识别：'+p.slice(0,90));}}
  else{if(current.key==='riddle'){const v=trim(body);if(v)current.groups=[[((current.groups[0]?.[0]||'')+'\n'+v).trim().slice(0,1000)]];return;}const a=values(current.key,body);if(a.length){if(!current.groups.length)current.groups=[[]];current.groups[0].push(...a);}else if(body.trim())warnings.push(current.label+'有未可靠识别的内容');}
 }
 for(let line of lines){line=line.trim();if(!line)continue;
  // Historical periods and explicit dates cannot leak into current inputs.
  const m=line.match(/^(?:第\s*)?(?:(20\d{2})[-年]?\s*)?(\d{1,3})\s*期\s*[:：.-]?\s*(.*)$/)||line.match(/^(20\d{2})[-—](\d{1,3})\s*(.*)$/);
  if(m){push();activeIssue=(m[1]?Number(m[1]):y)*1000+Number(m[2]);if(activeIssue===issue)found=true;line=m[3].trim();if(!line&&heading&&activeIssue===issue){const c=classify(heading,source);if(c)current={...c,label:heading,groups:[]};}if(!line)continue;}
  if(source==='S2'&&activeIssue===issue){const row=line.match(/^[【\[]\s*(?:复式连肖|三连肖|3连肖)(?:\s*\/[^】\]]{1,24})?\s*[】\]]\s*(.*)$/);if(row){push();current={key:'lx3',label:'复式连肖／三连肖',action:'track',groups:[]};append(row[1]);continue;}}
  const colon=line.match(/^([^:：]{1,80})[:：]\s*(.*)$/)||line.match(/^([^【\[（(]{1,80}?)([【\[（(].*)$/);
  // Allow title blocks followed by rows such as “363期 【小】”, and explicit standard label:value.
  const name=colon?labelClean(colon[1]):labelClean(line.replace(/开奖.*$/,''));
  const c=classify(name,source);
  if(c){push();heading=name;if(activeIssue===issue){current={...c,label:name,groups:[]};if(colon&&colon[2])append(colon[2]);}continue;}
  if(activeIssue!==issue)continue;
  if(!current&&heading){const k=classify(heading,source);if(k)current={...k,label:heading,groups:[]};}
  if(current)append(line);
 }
 push();
 if(!found)warnings.unshift('正文没有明确的目标期号，不能自动归档；请补上 YYYY-期数 标题并核对。');
 const clean=[],seen=new Set();for(const f of fields){const k=JSON.stringify([f.key,f.label,f.action,f.groups]);if(!seen.has(k)){seen.add(k);clean.push(f);}}
 return {source,issue,found,fields:clean,warnings:uniq(warnings)};
}
function validate(r,lot){if(!r||r.lot!==lot||!['xa','la','gc','xgc'].includes(lot)||!S[r.source]||!C.validIssue(r.targetPeriod)||!Array.isArray(r.fields)||!r.fields.length||r.fields.length>40||!Number.isFinite(Date.parse(r.capturedAt)))throw Error('来源、彩种、期号或栏目不合法');
 const fields=r.fields.map(f=>canonicalField(f,r.source)),key='source166:'+lot+':'+r.source+':'+r.targetPeriod+':'+JSON.stringify(fields.map(f=>[f.key,f.label,f.action,f.groups]));
 if(key.length>7500)throw Error('单份资料过大，请拆分栏目');
 return {key,lot,source:r.source,url:S[r.source].url,targetPeriod:Number(r.targetPeriod),fields,capturedAt:r.capturedAt,preDraw:r.preDraw===true,origin:r.origin==='auto'?'auto':r.origin==='verified'?'verified':'manual',capturePrecision:r.capturePrecision==='minute'?'minute':undefined,raw:trim(r.raw).slice(0,2800)};
}
function make(parsed,lot,{raw='',now=Date.now(),next=null,day=null,settled=false}={}){if(!parsed.found)throw Error('未确认正文期号，不能保存');const date=C.day(day),cut=date?Date.parse(date+'T21:30:00+08:00'):NaN;return validate({lot,source:parsed.source,targetPeriod:parsed.issue,fields:parsed.fields,capturedAt:new Date(now).toISOString(),preDraw:!settled&&next===parsed.issue&&Number.isFinite(cut)&&now<cut,raw},lot);}
function drawMap(rows){const map=new Map(),conflict=new Set();for(const r of rows||[]){const issue=C.issue(r.p,r.d||r.date);if(!issue||!C.validNumbers(r.n,r.t))continue;const prev=map.get(issue);if(prev&&(prev.t!==r.t||JSON.stringify(prev.n.slice().sort())!==JSON.stringify(r.n.slice().sort())))conflict.add(issue);else if(!prev)map.set(issue,r);}for(const p of conflict)map.delete(p);return {map,conflict};}
function selected(records,lot){const map=new Map();for(const raw of records||[]){let r;try{r=validate(raw,lot);}catch{continue;}for(const f of r.fields){if(r.source==='S4'&&r.targetPeriod>=2027002&&r.origin==='auto'&&!['z3in2','tail3','fiveNo'].includes(f.key))continue;const id=JSON.stringify([r.source,r.targetPeriod,f.key,f.label,f.action]);let entries=map.get(id);if(!entries){entries=[];map.set(id,entries);}entries.push({r,f});}}
 return [...map.values()].map(entries=>{entries.sort((a,b)=>Date.parse(a.r.capturedAt)-Date.parse(b.r.capturedAt));const {r,f}=entries[0],signatures=uniq(entries.map(e=>JSON.stringify(e.f.groups)));return {r,f,conflict:signatures.length>1,preDraw:entries.some(e=>e.r.preDraw)};});}
function intersection(records,lot,issue){const rows=selected(records,lot).filter(x=>x.r.targetPeriod===issue&&x.f.key==='pool'),pools=[];
 for(const id of ['S1','S2','S3']){const r=rows.filter(x=>x.r.source===id);if(r.length!==1||r[0].conflict||r[0].f.warnings.length)return {ready:false,missing:id,pools};pools.push(uniq(r[0].f.groups[0]));}
 return {ready:true,pools,all:pools[0].filter(n=>pools[1].includes(n)&&pools[2].includes(n)).sort((a,b)=>a-b)};}
function cacheIssue(row){const t=Date.parse(row.capturedAt),p=Number(row.period);if(!Number.isFinite(t))return null;if(C.validIssue(p))return p;if(!Number.isInteger(p)||p<1||p>366)return null;
 const day=new Date(t+8*3600000).toISOString().slice(0,10),y=+day.slice(0,4),stamp=Date.parse(day);const options=[y-1,y,y+1].map(year=>({year,date:new Date(Date.UTC(year,0,p)).toISOString().slice(0,10)})).filter(x=>x.date.slice(0,4)===String(x.year)).map(x=>({...x,dist:Math.abs(Date.parse(x.date)-stamp)})).sort((a,b)=>a.dist-b.dist);
 return options[0]&&options[0].dist<=7*86400000?options[0].year*1000+p:null;
}
function autoField(e,source){if(!e||e.status==='pending'||e.struck)return null;const x=e.extraEvidence;if(source==='S2'&&x?.kind==='lx3'&&e.game==='lx')return canonicalField({key:'lx3',label:'复式连肖／三连肖',action:'track',groups:x.groups},source); if(source==='S3'&&x?.kind==='zodiac8'&&e.game==='te')return canonicalField({key:'zodiac8',label:defs.zodiac8.label,action:'track',groups:x.groups},source);if(source==='S4'&&['z3in2','tail3'].includes(x?.kind))return canonicalField({key:x.kind,label:defs[x.kind].label,action:'track',groups:x.groups},source);if(source==='S4'&&x?.kind==='five')return canonicalField({key:'fiveNo',label:'五不中',action:'exclude',groups:[x.values]},source);if(source==='S4'&&x?.kind==='riddle')return canonicalField({key:'riddle',label:'刘伯温解一句玄机',action:'track',groups:[[x.values]]},source);const title=normalize(e.title||''),raw=normalize(e.predictionText||e.rawText||''),brackets=[...raw.matchAll(/[【\[〖〔]([^】\]〗〕]+)[】\]〗〕]/g)].map(m=>m[1]);
 const isZ3=source==='S4'&&/三中二|3中2/.test(title),isLX=source==='S4'&&/三连肖|3连肖/.test(title)||source==='S2'&&e.game==='lx'&&/复式连肖|三连肖|3连肖/.test(title),isTail=source==='S4'&&(/平特三连尾|三连尾/.test(raw)||/三连尾/.test(title));
 if(isZ3||isLX||isTail){const key=isZ3?'z3in2':isLX?'lx3':'tail3',groups=[];
  for(const b of brackets){const a=values(key,b);if(key==='tail3'?a.length>=3&&a.length<=10&&uniq(a).length===a.length:a.length===3&&uniq(a).length===3)groups.push(a);}
  if(!groups.length)return null;
  return canonicalField({key,label:defs[key].label,action:'track',groups},source);
 }
 const count=S[source]?.size;if(count&&e.game==='te'&&!/杀|排除/.test(title)&&new RegExp('(?:'+count+'|'+(count===30?'三十':'三十六')+')码').test(title)){
  if(!Array.isArray(e.numbers)||e.numbers.length!==count||uniq(e.numbers).length!==count)return null;
  return canonicalField({key:'pool',label:count+'码',action:'track',groups:[e.numbers]},source);
 }
 // Use previously validated claims only for direct special attributes. Do not infer meaning from prose.
 const q=root.SourceQuality||(typeof require==='function'?require('./source-quality'):null),c=q?.extract(e);
 if(!c||c.game!=='te')return null;const keys={'大小':'size','单双':'parity','合数':'sumParity','合数单双':'sumParity','波色':'wave','五行':'element','生肖':'zodiac','尾数':'tail','头数':'head','家野':'family'},key=keys[c.kind];if(!key)return null;
 let vs=c.values;if(key==='family')vs=vs.map(v=>v==='家禽'?'家':v==='野兽'?'野':v);if(key==='sumParity')vs=vs.map(v=>String(v).replace('合',''));
 return canonicalField({key,label:title,action:c.action,groups:[vs]},source);
}
function fromCache(cache){const out=[];for(const row of [...(cache?.sources||[]),...(cache?.previous||[])]){
 const source=Object.keys(S).find(k=>S[k].url===row?.url);if(!source||row.lot!=='xa'||!['read','stale'].includes(row.status)||!Array.isArray(row.entries))continue;const issue=cacheIssue(row);if(!issue)continue;
 const fields=[],seen=new Set(),raw=[];
 for(const e of row.entries){if(Number(e.period)!==Number(row.period)||e.lot!==row.lot)continue;try{const f=autoField(e,source);if(!f)continue;const sig=JSON.stringify([f.key,f.label,f.action,f.groups]);if(seen.has(sig))continue;seen.add(sig);fields.push(f);raw.push(trim(e.rawText||e.predictionText));}catch{}}
 if(!fields.length)continue;const capturedAt=row.capturedAt,year=Math.floor(issue/1000),p=issue%1000,day=new Date(Date.UTC(year,0,p)).toISOString().slice(0,10),cut=Date.parse(day+'T21:30:00+08:00');
 try{out.push(validate({lot:'xa',source,targetPeriod:issue,fields:fields.slice(0,40),capturedAt,preDraw:Date.parse(capturedAt)<cut,origin:'auto',raw:raw.join('\n')},'xa'));}catch{}
 }
 return mergeAuto(cache?.fourArchive166||[],out);
}
function fromObserved(data,lot){const out=[];for(const r of data?.records||[]){if(r?.lot!==lot||r.origin!=='verified'||!['S1','S2','S3'].includes(r.source)||r.url!==S[r.source].url)continue;try{const q=validate(r,lot);if(q.fields.some(f=>!['pool','zodiac8','size','parity','sumParity','wave','element','zodiac','tail','head','family','note','lx3'].includes(f.key)||f.key==='lx3'&&q.source!=='S2'||f.warnings.length&&f.key!=='lx3'))continue;out.push(q);}catch{}}return out;}
function observedStatus(data,lot,issue,field){const r=(data?.statuses||[]).find(r=>r.lot===lot&&Number(r.targetPeriod)===Number(issue)&&r.field===field&&r.source==='S3');return r&&r.status==='missing'?String(r.note||'尚未取得可靠正文'):null;}
function mergeAuto(...lists){const map=new Map();for(const list of lists){if(!Array.isArray(list))continue;for(const raw of list){try{let r=validate(raw,'xa');if(r.origin!=='auto')continue;const old=map.get(r.key);if(!old||Date.parse(r.capturedAt)<Date.parse(old.capturedAt))map.set(r.key,r);}catch{}}}return [...map.values()].sort((a,b)=>a.targetPeriod-b.targetPeriod||a.source.localeCompare(b.source));}
function intersectionAudit(records,rows,lot){const dm=drawMap(rows),issues=uniq((records||[]).filter(r=>r.lot===lot).map(r=>r.targetPeriod)).sort((a,b)=>a-b),out=[];
 for(const issue of issues){const x=intersection(records,lot,issue);if(!x.ready)continue;const d=dm.map.get(issue);if(!d||dm.conflict.has(issue))continue;
 const entries=selected(records,lot).filter(e=>e.r.targetPeriod===issue&&e.f.key==='pool'&&['S1','S2','S3'].includes(e.r.source));
 const cut=Date.parse(C.day(d.d||d.date)+'T21:30:00+08:00'),preDraw=entries.length===3&&entries.every(e=>e.preDraw&&Date.parse(e.r.capturedAt)<cut);
 out.push({issue,preDraw,pools:x.pools,all:x.all,actual:d.t,hit:x.all.includes(d.t),baseline:x.all.length/49});}
 return out;}
function score(f,draw,attr){const d=defs[f.key],pool=f.key==='zodiac8'?f.groups.flat():f.groups[0],balls=[...draw.n,draw.t],date=draw.d||draw.date;
 if(f.key==='fiveNo'){const normalHits=draw.n.filter(n=>pool.includes(n)),specialHit=pool.includes(draw.t);return {group:false,fiveNo:true,normalHits,specialHit,normalZero:normalHits.length===0,allZero:normalHits.length===0&&!specialHit};}
 if(d.group){const set=f.key==='lx3'?uniq(balls.map(n=>attr(n,date,'zodiac'))):f.key==='tail3'?uniq(draw.n.map(n=>n%10)):draw.n;const extra=f.key==='tail3'?uniq(balls.map(n=>n%10)):null;if(set.includes('?')||set.includes(null))return null;
  const hits=f.groups.map(g=>g.filter(v=>set.includes(v)).length),need=f.key==='z3in2'?2:3;
  return {group:true,hits,full:hits.filter(n=>n>=need).length,zero:hits.filter(n=>n===0).length,groupCount:hits.length,complete6:f.key==='tail3'?null:hits.length===6,extra:extra?f.groups.map(g=>g.filter(v=>extra.includes(v)).length):null};}
 const attrKey=f.key==='zodiac8'?'zodiac':f.key; const actual=f.key==='pool'?draw.t:attr(draw.t,date,attrKey);if(actual==null||actual==='?'||actual==='待核对')return null;const actualHit=pool.includes(actual),pass=f.action==='exclude'?!actualHit:actualHit;
 let baseline=null;const all=Array.from({length:49},(_,i)=>f.key==='pool'?i+1:attr(i+1,date,attrKey));if(all.every(a=>a!=null&&a!=='?'&&a!=='待核对')){const coverage=all.filter(v=>pool.includes(v)).length/49;baseline=f.action==='exclude'?1-coverage:coverage;}
 return {group:false,actual,pass,actualHit,baseline,...(f.key==='pool'?{normalHits:draw.n.filter(n=>pool.includes(n)),poolCount:pool.length}:f.key==='zodiac8'?{poolCount:pool.length}: {})};
}
function audit(records,rows,lot,attr){const {map,conflict}=drawMap(rows),groups=new Map();for(const e of selected(records,lot)){const {r,f}=e;if(['note','riddle'].includes(f.key))continue;const id=JSON.stringify([r.source,f.key,f.label,f.action]);const g=groups.get(id)||{source:r.source,key:f.key,label:f.label,action:f.action,pending:0,conflict:0,unmapped:0,incomplete:0,events:[]};groups.set(id,g);if(e.conflict||conflict.has(r.targetPeriod)){g.conflict++;continue;}if(f.key==='pool'&&f.warnings.length){g.incomplete++;continue;}const draw=map.get(r.targetPeriod);if(!draw){g.pending++;continue;}const result=score(f,draw,attr);if(!result){g.unmapped++;continue;}g.events.push({issue:r.targetPeriod,preDraw:e.preDraw&&Date.parse(r.capturedAt)<Date.parse(C.day(draw.d||draw.date)+'T21:30:00+08:00'),groups:f.groups,warnings:f.warnings,...result});}return [...groups.values()];}
// Keep each original three-zodiac group independent; never flatten the six groups.
function groupRules(f,source='S4',min=0,max=2){if(f?.key!=='lx3'||!(source==='S2'?[4,6].includes(f.groups.length):source==='S4'&&f.groups.length===6)||!Number.isInteger(min)||!Number.isInteger(max)||min<0||max>3||min>max||f.groups.some(g=>g.length!==3||uniq(g).length!==3||g.some(z=>!defs.lx3.valid.includes(z)))||new Set(f.groups.map(g=>g.slice().sort().join(''))).size!==f.groups.length)throw Error('原站三连肖分组或覆盖范围无效');return f.groups.map(g=>({zods:g.slice(),...(min?{min}:{}),max}));}
function groupEqual(a,b){return (a?.min||0)===(b?.min||0)&&Number(a?.max??a?.limit)===Number(b?.max??b?.limit)&&Array.isArray(a?.zods)&&Array.isArray(b?.zods)&&a.zods.length===b.zods.length&&a.zods.every(z=>b.zods.includes(z));}
function ruleCopy(f){if(f.key==='zodiac8')return '单：'+f.groups[0].join('、')+' 双：'+f.groups[1].join('、');if(f.key==='lx3')return f.groups.map(g=>'【'+g.join('')+'】 最多2肖').join('\n');if(f.key==='z3in2')return f.groups.map(g=>'【'+g.map(fmt).join(' ')+'】').join('\n');return f.groups.map(g=>g.map(v=>defs[f.key]?.kind==='digit'?String(v):fmt(v)).join('、')).join('\n');}
const api={S,defs,normalize,parse,validate,make,intersection,intersectionAudit,drawMap,audit,score,fmt,selected,fromCache,fromObserved,observedStatus,mergeAuto,groupRules,groupEqual,ruleCopy};root.FourSource166=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);


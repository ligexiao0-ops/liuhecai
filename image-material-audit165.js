(function(root){'use strict';
const calendar=root.DrawCalendar160||(typeof require==='function'?require('./draw-calendar160'):null);
const defs={
 focus:{label:'重点推介',type:'both'},z2:{label:'二中二',type:'normal',need:2,size:2},z3in2:{label:'三中二',type:'normal',need:2,size:3},z3:{label:'三中三',type:'normal',need:3,size:3},
 dark:{label:'暗码',type:'both'},special24:{label:'24码必中特',type:'special',size:24},special:{label:'平特一码',type:'both',size:1},nine:{label:'解九肖',type:'zodiac',size:9},pt:{label:'平特一肖',type:'zodiac',size:1},pt2:{label:'平特二肖',type:'zodiac',size:2},four:{label:'四肖中',type:'zodiac',size:4},
 wave:{label:'旺波',type:'note'},head:{label:'买头',type:'note'},tail:{label:'曝尾',type:'note'},phrase:{label:'一语中特',type:'note'},red:{label:'红字',type:'note'},word:{label:'一字记之曰',type:'note'},mystery:{label:'玄机测字',type:'note'},clash:{label:'冲肖',type:'note'},
 bag8:{label:'八卦',type:'zodiac',size:8},bag6:{label:'六卦',type:'zodiac',size:6},bag4:{label:'四卦',type:'zodiac',size:4},bag2:{label:'二卦',type:'zodiac',size:2},bag1:{label:'一卦',type:'zodiac',size:1}
};
const zods='鼠牛虎兔龙蛇马羊猴鸡狗猪',validBall=n=>Number.isInteger(n)&&n>=1&&n<=49,unique=a=>[...new Set(a)];
const labels={'重点推介':'focus','重点推荐':'focus','二中二':'z2','三中二':'z3in2','三中三':'z3','暗码':'dark','24码必中特':'special24','24码':'special24','平特一码':'special','解九肖':'nine','九肖':'nine','平特一肖':'pt','平特二肖':'pt2','四肖中':'four','旺波':'wave','买头':'head','曝尾':'tail','一语中特':'phrase','红字':'red','一字记之曰':'word','玄机测字':'mystery','冲肖':'clash','八卦':'bag8','六卦':'bag6','四卦':'bag4','二卦':'bag2','一卦':'bag1'};
const normalized=s=>String(s||'').normalize('NFKC').replace(/[澳門跑灣寶龍馬雞豬碼點薦紅藍綠買頭語機測閱沖單號]/g,c=>({'門':'门','碼':'码','點':'点','薦':'荐','寶':'宝','龍':'龙','馬':'马','雞':'鸡','豬':'猪','紅':'红','藍':'蓝','綠':'绿','買':'买','頭':'头','語':'语','機':'机','測':'测','閱':'阅','沖':'冲','單':'单','號':'号','灣':'湾'}[c]||c));
const fmt=x=>typeof x==='number'?String(x).padStart(2,'0'):String(x);
function detect(text){const t=normalized(text).slice(0,300),m=t.match(/\b(20\d{2})\s*[-—－]\s*(\d{1,3})\b/)||t.match(/\b(20\d{2})(\d{3})\s*期/),p=t.match(/第\s*(\d{1,3})\s*期/);return {source:t.includes('澳门六合宝典')?'澳门六合宝典':t.includes('澳门跑狗')?'澳门跑狗':'',year:m?+m[1]:null,period:m?+m[2]:p?+p[1]:null};}
function field(key,values,nth=1){const d=defs[key];if(!d||!Array.isArray(values)||!Number.isInteger(nth)||nth<1||nth>20||values.length>60)throw Error('栏目或字段格式不正确');let raw;
 if(d.type==='note'){raw=values.map(v=>String(v).trim()).filter(Boolean);if(raw.length>8||raw.some(v=>v.length>120))throw Error('文字栏目过长');}
 else if(d.type==='zodiac'){raw=values.map(v=>normalized(v).trim());if(raw.some(v=>v.length!==1||!zods.includes(v)))throw Error(d.label+'含无法确认的生肖');}
 else{raw=values.map(v=>typeof v==='number'?v:/^\d{1,2}$/.test(String(v))?Number(v):NaN);if(raw.some(v=>!validBall(v)))throw Error(d.label+'含非1—49的号码');}
 if(!raw.length)throw Error(d.label+'没有可核对的内容');
 const pool=unique(raw),warnings=[];if(raw.length!==pool.length)warnings.push('原文'+raw.length+'项，去重后'+pool.length+'项');
 if(d.size&&pool.length!==d.size)warnings.push('原栏目应为'+d.size+'项，实际'+pool.length+'项');
 return {key,nth,label:d.label,type:d.type,raw,pool,warnings,complete:!d.size||pool.length===d.size};
}
const pattern=new RegExp('(?:'+Object.keys(labels).sort((a,b)=>b.length-a.length).join('|')+')\\s*[:：]?','g');
function parse(text){const t=normalized(text),meta=detect(t),out=[],warnings=[],counts={};
 const hits=[...t.matchAll(pattern)];
 for(let i=0;i<hits.length;i++){const h=hits[i],key=labels[h[0].replace(/\s*[:：]?\s*$/,'')],d=defs[key];if(!d)continue;
  let rest=t.slice(h.index+h[0].length,hits[i+1]?.index??t.length).trimStart(),vals=[];
  if(d.type==='zodiac'){const m=rest.match(new RegExp('^['+zods+',，、\\s拖]+'));if(m)vals=[...m[0]].filter(v=>zods.includes(v));}
  else if(d.type==='note'){const m=rest.match(/^[^\n\r]+/);if(m)vals=[m[0].trim()];}
  else{const m=rest.match(/^(?:\d{1,2}(?!\d)(?:[\s,，、;；]+|(?=$|[^\d]))){1,60}/);if(m)vals=m[0].match(/\d{1,2}/g).map(Number);
   // Never reinterpret ranges, date numbers or uncertain joined digits as selected balls.
   if(/^\d{1,2}\s*[-~—至]\s*\d/.test(rest)||/^\d{3,}/.test(rest))vals=[];
  }
  if(!vals.length){warnings.push(d.label+'未可靠识别，请人工核对');continue}
  try{out.push(field(key,vals,counts[key]=(counts[key]||0)+1));}catch(e){warnings.push(e.message);}
 }
 return {...meta,fields:out,warnings};
}
function fromInput(text){const t=String(text||'').trim();if(!t)throw Error('请粘贴识别文字或结构化JSON');if(!/^[{[]/.test(t))return [parse(t)];
 let data;try{data=JSON.parse(t);}catch{throw Error('JSON格式不完整，请检查粘贴内容');}const docs=Array.isArray(data)?data:[data];if(docs.length>100)throw Error('每批最多100份');
 return docs.map(doc=>{if(!doc||!Array.isArray(doc.fields)||doc.fields.length>60)throw Error('缺少fields栏目');const counts={};return {source:String(doc.source||'').trim(),year:Number(doc.year)||null,period:Number(doc.period)||null,fields:doc.fields.map(f=>field(f.key,f.raw??f.values,counts[f.key]=(counts[f.key]||0)+1)),warnings:[]};});
}
function validate(r,lot){if(!r||r.lot!==lot||!['xa','la','gc','xgc'].includes(lot)||!calendar.validIssue(r.targetPeriod)||typeof r.source!=='string'||!r.source.trim()||r.source.length>80||!Array.isArray(r.fields)||!r.fields.length||r.fields.length>60||!Number.isFinite(Date.parse(r.verifiedAt)))throw Error('资料来源、彩种、期号或核对时间有误');
 const counts={},fields=r.fields.map(f=>field(f.key,f.raw,counts[f.key]=(counts[f.key]||0)+1));
 const signature=JSON.stringify(fields.map(f=>[f.key,f.nth,f.raw]));
 const key='img165:'+lot+':'+r.targetPeriod+':'+r.source.trim()+':'+signature;
 const rawText=String(r.rawText||'').slice(0,2200);if(key.length>4000)throw Error('单份栏目数据过多，请分成两份');
 return {key,lot,targetPeriod:Number(r.targetPeriod),source:r.source.trim(),fields,verifiedAt:r.verifiedAt,rawText,preDraw:r.preDraw===true,origin:r.origin==='image'?'image':'paste'};
}
function make(doc,lot,{source,year,period,rawText='',origin='paste',now=Date.now(),drawDay=null,next=null,settled=false}={}){
 const y=Number(year??doc.year),p=Number(period??doc.period);
 if(!Number.isInteger(y)||y<2020||y>2099||!Number.isInteger(p)||p<1||p>999)throw Error('请核对年份和期号');
 if(doc.year&&doc.year!==y||doc.period&&doc.period!==p)throw Error('原图期号与确认期号不同，请核对；不能直接覆盖');
 const targetPeriod=y*1000+p,day=calendar.day(drawDay),cut=day?Date.parse(day+'T21:30:00+08:00'):NaN;
 return validate({lot,targetPeriod,source:source||doc.source,fields:doc.fields,rawText,verifiedAt:new Date(now).toISOString(),preDraw:!settled&&next===targetPeriod&&Math.floor(targetPeriod/1000)===Number(day?.slice(0,4))&&Number.isFinite(cut)&&now<cut,origin},lot);
}
function choose(n,k){if(k<0||k>n)return 0;k=Math.min(k,n-k);let r=1;for(let i=1;i<=k;i++)r=r*(n-i+1)/i;return r;}
function normalDist(m){return Array.from({length:7},(_,k)=>choose(m,k)*choose(49-m,6-k)/choose(49,6));}
function drawMap(rows){const map=new Map(),conflict=new Set();for(const r of rows||[]){const issue=calendar.issue(r.p,r.d||r.date);if(!issue||!calendar.validNumbers(r.n,r.t))continue;
 const old=map.get(issue);if(old&&(old.t!==r.t||old.n.slice().sort((a,b)=>a-b).join()!==r.n.slice().sort((a,b)=>a-b).join()))conflict.add(issue);else if(!old)map.set(issue,r);}
 for(const i of conflict)map.delete(i);return {map,conflict};}
function audit(records,rows,lot){const {map,conflict}=drawMap(rows),groups=new Map(),seen=new Map();
 for(const item of records||[]){let r;try{r=validate(item,lot);}catch{continue}for(const f of r.fields){if(f.type==='note')continue;const id=[r.source,r.targetPeriod,f.key,f.nth].join('|'),p=seen.get(id)||[];p.push({r,f});seen.set(id,p);}}
 for(const copies of seen.values()){const {r,f}=copies[0],key=[r.source,f.key,f.nth].join('|'),g=groups.get(key)||{source:r.source,key:f.key,nth:f.nth,label:f.label,type:f.type,events:[],pending:0,conflicts:0,incomplete:0};groups.set(key,g);
 const sigs=unique(copies.map(c=>JSON.stringify(c.f.pool.slice().sort())));if(sigs.length!==1||conflict.has(r.targetPeriod)){g.conflicts++;continue;}
 const d=map.get(r.targetPeriod);if(!d){g.pending++;continue;}const preDraw=copies.some(c=>c.r.preDraw&&Date.parse(c.r.verifiedAt)<Date.parse(calendar.day(d.d||d.date)+'T21:30:00+08:00')),n=f.pool;
 let hits=[],special=null,base=null,baseFull=null,full=null;
 if(f.type==='zodiac'){const zz=unique([...d.n,d.t].map(v=>calendar.zodiacFor(v,d.d||d.date)));if(zz.includes(null)){g.incomplete++;continue;}hits=n.filter(v=>zz.includes(v));if(f.complete)full=hits.length===n.length;}
 else{hits=n.filter(v=>d.n.includes(v));special=f.type==='normal'?null:n.includes(d.t);const dist=normalDist(n.length);base=f.type==='special'?1-n.length/49:dist[0];const need=defs[f.key].need;if(f.type==='special'){full=special;baseFull=n.length/49;}else if(need&&f.complete){full=hits.length>=need;baseFull=dist.slice(need).reduce((a,b)=>a+b,0);}}
 if(!f.complete)g.incomplete++;g.events.push({issue:r.targetPeriod,preDraw,pool:n,hits,special,full,base,baseFull,complete:f.complete});
 }
 return [...groups.values()].sort((a,b)=>a.source.localeCompare(b.source,'zh')||Object.keys(defs).indexOf(a.key)-Object.keys(defs).indexOf(b.key)||a.nth-b.nth);
}
function summary(events,type){const n=events.length,distribution=Array(7).fill(0),full=events.filter(e=>e.full!==null),zero=events.filter(e=>type==='special'?!e.special:e.hits.length===0),base=events.filter(e=>e.base!==null),withSpecial=events.filter(e=>e.special!==null);
 for(const e of events)distribution[Math.min(6,e.hits.length)]++;
 return {n,distribution,zero:zero.length,miss:n-zero.length,specialHit:withSpecial.filter(e=>e.special).length,specialN:withSpecial.length,full:full.filter(e=>e.full).length,fullN:full.length,baselineZero:base.length?base.reduce((s,e)=>s+e.base,0)/base.length:null,baselineFull:full.some(e=>e.baseFull!==null)?full.reduce((a,e)=>a+e.baseFull,0)/full.length:null};
}
const api={defs,detect,field,parse,fromInput,validate,make,normalDist,audit,summary,fmt};
root.ImageMaterialAudit165=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);

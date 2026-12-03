(function(){
'use strict';
let page=0,target='all',gameFilter='all',originFilter='all',actionFilter='all';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>typeof n==='number'?String(n).padStart(2,'0'):n;
const games={te:'特码',z3:'三中三',z3in2:'三中二',normal:'正码范围',z2:'二中二',tc:'特串',lx:'连肖',pt:'平特肖'};
const origins={system:'系统推荐',random:'随机组',manual:'自选',retrospective:'事后核对'};
function friendly(s){const names={te:'特码',z3:'三中三',z3in2:'三中二',normal:'正码范围',z2:'二中二',tc:'特串',lx:'连肖',pt:'平特肖',track:'选用','exclude-combination':'排除整组',exclude:'排除',balance:'均衡方案',frequency:'频率方案',rebound:'遗漏回补方案',wide24:'24码范围', 'six-zodiac':'六肖范围',te24:'热16＋遗漏8', 'te-ex4':'特码低频4码排除',z12:'热8＋遗漏4复式',z8:'热6＋遗漏2复式','z-ex4':'正码低频4码排除'};return String(s).replace(new RegExp('\\b('+Object.keys(names).sort((a,b)=>b.length-a.length).join('|')+')\\b','g'),v=>names[v]).replace(/\bcontinuity\b/g,'同肖同尾延续').replace(/\bcomplement\b/g,'同肖换号').replace(/\bcooccurrence\b/g,'历史同开组合').replace(/\bkill4\b/g,'低排序四码排除').replace(/structure-(\d+)/g,'搭配方案$1').replace(/\b(?:undefined|null|NaN)\b/g,'未记录').split(/\s*[·•]\s*/).map(v=>names[v]||(/^\d{8}$/.test(v)?'版本'+v:v.replace(/^attribute-/,'属性：'))).join(' · ');}
function origin(row){
 if(row.retrospective)return 'retrospective';
 if(['random-batch','simulation'].includes(row.arm)||/随机/.test(row.label||''))return 'random';
 return ['fixed','filtered'].includes(row.arm)||row.recordId&&row.modelVersion&&row.arm!=='manual'?'system':'manual';
}
function archivedRecommendations(){
 const numberPool=p=>Array.isArray(p)&&p.length>0&&p.every(n=>Number.isInteger(n)&&n>=1&&n<=49);
 const zodiacPool=p=>Array.isArray(p)&&p.length>0&&p.every(z=>typeof z==='string'&&/^[鼠牛虎兔龙蛇马羊猴鸡狗猪]$/.test(z));
 const from=(r,game,pool,label,version,savedAt)=>({lot:CUR_LOT,targetPeriod:RecordVault.archivePeriod(r),
  arm:'fixed',game,pool,label,strategy:label,modelVersion:version,savedAt,retrospective:r.backfill===true});
 const oldModel=(UP.v1008_forecasts||[]).filter(r=>r.lot===CUR_LOT).flatMap(r=>[
  numberPool(r.z3_8)&&from(r,'z3',r.z3_8,'旧版原存8码',r.algorithmVersion,r.generatedAt),
  numberPool(r.z3_13)&&from(r,'z3',r.z3_13,'旧版原存13码',r.algorithmVersion,r.generatedAt),
  zodiacPool(r.lx6)&&from(r,'lx',r.lx6,'旧版原存六肖范围（至少5肖）',r.algorithmVersion,r.generatedAt)
 ].filter(Boolean));
 const oldTriples=(UP.z3l_history||[]).flatMap(r=>[
  numberPool(r.top3)&&from(r,'z3',r.top3,'旧版主推三码'),
  numberPool(r.top6)&&from(r,'z3',r.top6,'旧版复式6码')
 ].filter(Boolean));
 const oldLinked=(UP.lx5_history||[]).flatMap(r=>[
  ['主推',r.main],['备选1',r.alt1],['备选2',r.alt2]
 ].filter(([,pool])=>zodiacPool(pool)).map(([label,pool])=>from(r,'lx',pool,'旧版五连肖 · '+label)));
 return oldModel.concat(oldTriples,oldLinked);
}
function option(value,name,selected){
 return '<option value="'+esc(value)+'"'+(String(value)===selected?' selected':'')+'>'+esc(name)+'</option>';
}
function rowHtml(r,g){
 const exclusion=r.exclusionResult,rule=PredictionReview.specialRule(r);
 const result=r.result,kind=r.game==='lx'?(r.pool.length<=5?r.pool.length+'连肖':r.pool.length+'肖范围'):games[r.game];
 const exact=r.game==='z3'&&r.pool.length===3&&(!r.action||r.action==='track');
 const range=r.game==='z3'&&r.pool.length>3&&(!r.action||r.action==='track');
 const label=r.action==='exclude-combination'?'整组最多 '+(r.maxHits??(r.game==='lx'?r.pool.length-1:2))+' 项':r.action==='exclude'?'逐个排除':'原组';
 const mark=result?(exact?(result.success?'🟢 三码全中':'🔴 未全中'):range?(result.success?'🟢 范围覆盖三码':'🔴 范围不足三码'):result.success?'🟢 准':'🔴 错')+(r.game==='te'?'':' · 中'+result.hits.length+(r.game==='lx'||r.game==='pt'?'肖':'个')):r.conflictingDraw?'开奖记录冲突，待核实':rule&&r.draw?'属性资料待核对':'🟠 待录入开奖';
 return '<article style="border-top:1px solid #ddd;padding:8px"><b>第'+r.targetPeriod+'期 · '+esc(origins[r.origin]+' · '+friendly(r.label||r.strategy||'保存方案'))+'</b> <strong style="color:'+(result?(result.success?'#18733e':'#bb2525'):'#a76c00')+'">'+mark+'</strong>'
  +' <small>同类准 '+g.h+'/'+g.n+'</small><p>'+esc(kind+' · '+label)+' '+(rule?esc(rule.key+'【'+rule.values.join('、')+'】'):CandidateDisplay.summary(r.pool))+'</p>'
  +(result&&!rule?'<p>'+(r.action==='exclude'?'实际误排':'命中')+' <b style="color:'+(r.action==='exclude'?'#bb2525':'#18733e')+'">'+(result.hits.map(fmt).join('、')||'无')+'</b> · 未中 <span style="color:#bb2525">'+(r.pool.filter(x=>!result.hits.includes(x)).map(fmt).join('、')||'无')+'</span></p>':'')
  +(rule&&r.draw?'<p>实开特码 <b>'+fmt(r.draw.t)+'</b>'+
    (result?.attribute?' · '+esc(rule.key+' '+result.attribute.actual)+' · 属性'+(result.success?'准':'错'):'')+
    '。原留存号码池 '+CandidateDisplay.pool(r.pool)+' · 特码'+(r.pool.includes(r.draw.t)?'落在池内':'落在池外')+'</p>':
    r.game==='te'&&r.draw?'<p>实开特码 <b>'+fmt(r.draw.t)+'</b> · '+(r.pool.includes(r.draw.t)?'落在原组':'落在原组外')+'</p>':'')
  +(r.exclusionPool?.length?'<p>当时累计排除并集 '+r.exclusionPool.length+' 码 · '+esc(r.exclusionPool.map(fmt).join('、'))+
   (exclusion?'<br>累计误排 '+exclusion.hits.length+' 个正码【'+esc(exclusion.hits.map(fmt).join('、')||'无')+'】':'')+'</p>':'')
  +(result?.normalReference?'<p>特码候选在正码另出现 '+result.normalReference.length+' 个 · '+result.normalReference.map(fmt).join('、')+'</p>':'')
  +(r.savedAt?'<small>保存于 '+esc(new Date(r.savedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}))+'</small>':'')+'</article>';
}
function tripleReview(rows){
 const exact=rows.filter(r=>r.game==='z3'&&(!r.action||r.action==='track')&&r.pool.length===3&&
  !r.retrospective&&new Set(r.pool).size===3&&r.pool.every(n=>Number.isInteger(n)&&n>=1&&n<=49));
 const labels={random:'随机三码',system:'系统推荐三码',manual:'自选保存三码'};
 return '<div id="z3-settle146"><h4>三中三原组命中</h4><p>按期和来源对相同三码去重。必须三个号码都在六个正码里才计全中。复式范围在逐组明细中单列。</p>'+
  Object.entries(labels).filter(([kind])=>exact.some(r=>r.origin===kind)).map(([kind,label])=>{
   const groups=new Map();
   for(const r of exact.filter(row=>row.origin===kind))groups.set(r.targetPeriod+'|'+r.pool.slice().sort((a,b)=>a-b).join(),r);
   const list=[...groups.values()],counts=[0,0,0,0],periods=new Set();
   for(const r of list)if(r.result){counts[r.result.hits.length]++;periods.add(r.targetPeriod);}
   const graded=counts.reduce((a,b)=>a+b,0);
   const winners=list.filter(r=>r.result?.success).map(r=>'第'+r.targetPeriod+'期【'+r.pool.map(fmt).join('、')+'】');
   return '<p><b>'+label+'</b> · 全中 '+counts[3]+'/'+graded+' 组，已核 '+periods.size+' 期，待核 '+(list.length-graded)+
    ' 组。中0／1／2／3码 '+counts.join('／')+
    (winners.length?'<br>全中记录 '+esc(winners.slice(0,10).join('；'))+(winners.length>10?'（显示最近10组）':''):'')+'</p>';
  }).join('')+
  (!exact.length?'<p>当前筛选暂无提前留存的独立三码组。</p>':'')+'</div>';
}
function playReview(rows){
 const names={attribute:'特码属性',te:'特码号码',z3:'三中三',z3in2:'三中二',normal:'正码范围',z2:'二中二',tc:'特串',lx:'连肖',pt:'平特肖'};
 const groups=new Map();
 for(const row of rows){
  if(row.retrospective)continue;
  const game=PredictionReview.specialRule(row)?'attribute':row.game;
  const operation=row.action||'track';
  if(game==='z3'&&operation==='track')continue;
  const label=names[game]+(operation==='exclude'?'逐个排除':operation==='exclude-combination'?'整组排除':operation==='range-combination'?'范围限制':'方案');
  const stat=groups.get(label)||[0,0,0];
  if(row.result)stat[row.result.success?0:1]++;else stat[2]++;
  groups.set(label,stat);
 }
 if(!groups.size)return '';
 return '<div id="play-settle147"><h4>各玩法留存成绩</h4>'+[...groups].map(([label,[won,missed,pending]])=>
  '<p><b>'+esc(label)+'</b> · 准 '+won+'/'+(won+missed)+' 组，待核 '+pending+' 组</p>').join('')+'</div>';
}
function show(){
 if(activeTab!=='rev')return;
 const manual=typeof CopyAudit!=='undefined'&&typeof COPY_HISTORY!=='undefined'?COPY_HISTORY.filter(r=>r.lot===CUR_LOT).map(r=>CopyAudit.parse(r,gz)).filter(Boolean):[];
 const saved=[...(UP.practice_forecasts||[]),...(UP.practical_actions||[]),...manual,...archivedRecommendations()];
 const eligible=saved.filter(r=>r.lot===CUR_LOT&&!r.invalidSource&&r.pool?.length&&Object.hasOwn(games,r.game));
 const full=typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:DR;
 const draws=PredictionReview.drawMap(full);
 const records=PredictionReview.unique(PredictionReview.expand(eligible));
 const graded=records.filter(r=>(gameFilter==='all'||r.game===gameFilter)&&(originFilter==='all'||origin(r)===originFilter)&&(actionFilter==='all'||(r.action||'track')===actionFilter)).map(r=>({
  ...r,draw:draws.map.get(Number(r.targetPeriod)),origin:origin(r),conflictingDraw:draws.conflicts.has(Number(r.targetPeriod)),result:PredictionReview.score(r,draws.map.get(Number(r.targetPeriod)),gz),
  exclusionResult:r.exclusionPool?.length?PredictionReview.score({...r,pool:r.exclusionPool},draws.map.get(Number(r.targetPeriod)),gz):null
 }));
 const groupKey=r=>JSON.stringify([r.game,origins[r.origin],r.action||'track',r.pool.length,r.modelVersion||'旧版',r.strategy||String(r.label||'自选').replace(/第?\d+[期组]/g,'')]);
 const groups=new Map();
 for(const r of graded){
  const key=groupKey(r);
  if(!groups.has(key))groups.set(key,{h:0,n:0,pending:0});
  const g=groups.get(key);
  if(r.result){g.n++;g.h+=Number(r.result.success);}else g.pending++;
 }
 const periods=[...new Set(graded.map(r=>Number(r.targetPeriod)))].sort((a,b)=>b-a);
 const shown=target==='all'?'all':periods.includes(Number(target))?target:String(periods.find(p=>draws.map.has(p))||periods[0]||'all');
 const listed=graded.filter(r=>shown==='all'||String(r.targetPeriod)===shown).sort((a,b)=>Number(b.targetPeriod)-Number(a.targetPeriod)||String(b.savedAt||'').localeCompare(String(a.savedAt||'')));
 page=Math.min(page,Math.max(0,Math.ceil(listed.length/30)-1));
 const filters=[
  ['review-game','玩法',gameFilter,Object.entries(games)],
  ['review-origin','来源',originFilter,Object.entries(origins)],
  ['review-action','操作',actionFilter,[['track','选用／保存'],['exclude','逐个排除'],['exclude-combination','整组排除'],['range-combination','范围限制']]],
  ['review-target','期数',shown,periods.map(p=>[p,'第'+p+'期（'+graded.filter(r=>Number(r.targetPeriod)===p).length+'组）'])]
 ].map(([id,title,value,options])=>'<label>'+title+' <select id="'+id+'">'+option('all','全部',value)+options.map(([v,t])=>option(v,t,value)).join('')+'</select></label>').join('　');
 const html='<section id="prediction-review" class="card" style="border:2px solid #176c52"><h3>原组复盘 · 真实开奖</h3><p>按留档时的目标期核对。三中三使用六个正码，连肖按原组所选生肖全部开出判断。可筛选「随机组」查看每组原号码和命中明细。</p><p>'+filters+'</p>'+((gameFilter==='all'||gameFilter==='z3')?tripleReview(listed):'')+playReview(listed)
  +'<details><summary>查看累计准错</summary>'+[...groups].map(([key,g])=>'<p><b>'+esc(friendly(JSON.parse(key).join(' · ')))+'</b> · 准 '+g.h+'/'+g.n+' · 待核对 '+g.pending+'</p>').join('')+'</details>'
  +'<p>共 '+listed.length+' 组 · 第 '+(page+1)+' 页 <button type="button" data-review-page="-1"'+(!page?' disabled':'')+'>上一页</button> <button type="button" data-review-page="1"'+((page+1)*30>=listed.length?' disabled':'')+'>下一页</button></p>'
  +listed.slice(page*30,page*30+30).map(r=>rowHtml(r,groups.get(groupKey(r)))).join('')
  +(!listed.length?'<p>当前筛选没有已保存的原组。</p>':'')+'</section>';
 const box=document.getElementById('tabContent');
 const old=document.getElementById('prediction-review');
 if(old)old.outerHTML=html;else box?.insertAdjacentHTML('afterbegin',html);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-review-page]');if(!b)return;
 page=Math.max(0,page+Number(b.dataset.reviewPage));show();
});
document.addEventListener('change',e=>{
 if(e.target.id==='review-game')gameFilter=e.target.value;
 else if(e.target.id==='review-origin')originFilter=e.target.value;
 else if(e.target.id==='review-action')actionFilter=e.target.value;
 else if(e.target.id==='review-target')target=e.target.value;
 else return;
 page=0;show();
});
const base=window.render;
window.render=function(){const result=base.apply(this,arguments);show();return result;};
show();
})();

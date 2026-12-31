(function(root){'use strict';
// Read-only comparison of the existing independently generated plans. No change to either model.
const C=root.DrawCalendar160||(typeof require==='function'?require('./draw-calendar160.js'):null);
const Z=[...'鼠牛虎兔龙蛇马羊猴鸡狗猪'],num=n=>Number.isInteger(n)&&n>=1&&n<=49,uniq=a=>[...new Set(a)],valid=(a,size,test)=>Array.isArray(a)&&a.length===size&&uniq(a).length===size&&a.every(test);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=n=>String(n).padStart(2,'0');
function compare(lx,pool,date,draw){
 if(!valid(lx,5,z=>Z.includes(z))||!Array.isArray(pool)||!pool.length||pool.length>8||!valid(pool,pool.length,num)||!C.day(date))return null;
 const z=n=>C.zodiacFor(n,date),ns=pool.map(n=>({n,z:z(n)}));if(ns.some(x=>!x.z))return null;
 const groups=lx.map(x=>({z:x,nums:ns.filter(n=>n.z===x).map(n=>n.n)}));
 const overlap=ns.filter(n=>lx.includes(n.z)),outside=ns.filter(n=>!lx.includes(n.z)),missing=groups.filter(g=>!g.nums.length).map(g=>g.z);
 const result={lx:lx.slice(),pool:pool.slice(),ns,groups,overlap,outside,missing,represented:5-missing.length,poolSize:pool.length};
 if(!draw||!C.validNumbers(draw.n,draw.t))return result;
 const actualNormal=uniq(draw.n.map(z)),specialZ=z(draw.t),actualLinked=uniq(actualNormal.concat(specialZ));if(actualLinked.some(x=>!x))return result;
 const lxHits=lx.filter(x=>actualLinked.includes(x)),lxNormalHits=lx.filter(x=>actualNormal.includes(x)),hitNumbers=pool.filter(n=>draw.n.includes(n)),actualNormalInLx=draw.n.filter(n=>lx.includes(z(n))),normalMissing=actualNormalInLx.filter(n=>!pool.includes(n));
 return {...result,actualNormal,specialZ,actualLinked,lxHits,lxNormalHits,specialOnly:lxHits.filter(x=>!actualNormal.includes(x)),hitNumbers,actualNormalInLx,normalMissing,
  linkedNumberHits:hitNumbers.filter(n=>lx.includes(z(n))),outsideNumberHits:hitNumbers.filter(n=>!lx.includes(z(n))),
  lxSuccess:lxHits.length===5,normalSuccess:hitNumbers.length>=3};
}
function verifiedRecords(records,draws,lot,now=Date.now()){
 // Each side must be a prospective, selected record of the same period, same model version.
 // Different save times are surfaced and not silently treated as a simultaneous batch.
 const byIssue=new Map(),conflicts=new Set();
 for(const d of draws||[]){const date=C.day(d.d||d.date),issue=C.issue(d.p,date);if(!date||!issue||!C.validNumbers(d.n,d.t))continue;
  const old=byIssue.get(issue);if(old&&JSON.stringify([date,d.n,d.t])!==JSON.stringify([old.date,old.draw.n,old.draw.t]))conflicts.add(issue);else byIssue.set(issue,{date,draw:d});}
 for(const issue of conflicts)byIssue.delete(issue);
 const pairs=new Map(),conflicted=new Set();
 for(const r of records||[]){
  if(r?.lot!==lot||!['lx','z3'].includes(r.game)||!r.prospective137||r.retrospective||r.selected!==true||r.arm!==r.activeMode||!r.modelVersion||!r.sourceFingerprint||(r.action||'track')!=='track')continue;
  const issue=C.issue(r.targetPeriod),prev=C.issue(r.sourcePeriod),d=byIssue.get(issue),at=Date.parse(r.savedAt),until=Number(r.validUntil);
  if(!d||!byIssue.has(prev)||!C.isNextIssue(prev,issue)||!Number.isFinite(at)||!Number.isFinite(until)||at>=until||at>now||C.day(new Date(until+8*3600000).toISOString())!==d.date||
   until>Date.parse(d.date+'T21:30:00+08:00')||at>=Date.parse(d.date+'T21:30:00+08:00'))continue;
  const vals=r.pool;if(!valid(vals,r.game==='lx'?5:8,r.game==='lx'?z=>Z.includes(z):num))continue;
  // Main five-zodiac group must match the saved main pool where groups are present.
  if(r.game==='lx'&&r.groups&&(!valid(r.groups[0],5,z=>Z.includes(z))||vals.join(',')!==r.groups[0].join(',')))continue;
  const id=issue+'|'+r.game,old=pairs.get(id);
  if(!old||old.at<at)pairs.set(id,{r,at});else if(old.at===at&&JSON.stringify([old.r.modelVersion,old.r.pool])!==JSON.stringify([r.modelVersion,vals]))conflicted.add(id);
 }
 const out=[];
 for(const [issue,d] of byIssue){
  const a=pairs.get(issue+'|lx'),b=pairs.get(issue+'|z3');if(!a||!b||conflicted.has(issue+'|lx')||conflicted.has(issue+'|z3')||a.r.modelVersion!==b.r.modelVersion||a.r.sourcePeriod!==b.r.sourcePeriod)continue;
  const x=compare(a.r.pool,b.r.pool,d.date,d.draw);if(!x?.actualLinked)continue;
  out.push({...x,issue,date:d.date,lxSaved:a.r.savedAt,normalSaved:b.r.savedAt,version:a.r.modelVersion});
 }
 return out.sort((a,b)=>b.issue-a.issue);
}
const nums=a=>a.map(fmt).join('、')||'无',zs=a=>a.join('、')||'无';
function present(x){if(!x)return '<p>当前缺少同一期完整五连肖或有效正码池；不拼接其它策略或旧期开奖。</p>';
 return '<p>主选五连肖：<b>'+esc(zs(x.lx))+'</b>｜原'+x.poolSize+'码池：<b>'+esc(nums(x.pool))+'</b></p>'+
 '<p>号码落于五连肖：<b>'+x.overlap.length+'/'+x.poolSize+'码</b>；五肖中有号码代表：<b>'+x.represented+'/5肖</b></p>'+
 '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:5px">'+x.groups.map(g=>'<div style="padding:6px 7px;background:'+(g.nums.length?'#ecfdf5':'#fff7ed')+';border-radius:6px"><b>'+esc(g.z)+'</b><br>'+esc(nums(g.nums))+'</div>').join('')+'</div>'+
 '<p>五连肖未被八码代表：'+esc(zs(x.missing))+'。五肖以外号码：'+esc(x.outside.map(v=>fmt(v.n)+' '+v.z).join('、')||'无')+'。</p>';
}
function historyHtml(rows){
 const four=rows.filter(x=>x.lxHits.length===4);
 return '<p><b>真实复盘（同彩种、同一期、开奖前保留的主组五肖与8码池）</b>：'+rows.length+'期'+
 (rows.length?'；五连全中 '+rows.filter(x=>x.lxSuccess).length+'/'+rows.length+'期；8码含至少3正码 '+rows.filter(x=>x.normalSuccess).length+'/'+rows.length+'期。':'。暂无合格原始配对，不补造历史成绩。')+'</p>'+
 (four.length?'<p>五连肖中4肖共'+four.length+'期，其中8码仅中0—2个正码 '+four.filter(x=>!x.normalSuccess).length+'期。独立计分，不能由四肖覆盖推出八码命中。</p>':'')+
 '<details'+(rows.length&&rows.length<=3?' open':'')+'><summary>逐期交叉复盘（最近20期）</summary>'+rows.slice(0,20).map(x=>'<article style="border:1px solid #d2e3e4;border-radius:7px;padding:7px;margin:7px 0"><b>'+esc(x.issue)+'期 · 五连中'+x.lxHits.length+'/5肖 '+(x.lxSuccess?'✓完整命中':'未完整命中')+'；八码中'+x.hitNumbers.length+'/6正码 '+(x.normalSuccess?'达≥3码':'未达3码')+'</b>'+present(x)+'<p>七球实际生肖：'+esc(zs(x.actualLinked))+'；六正码实际生肖：'+esc(zs(x.actualNormal))+'；特码生肖：'+esc(x.specialZ)+'</p><p>五连主组命中肖：'+esc(zs(x.lxHits))+'；仅特码贡献的命中肖：'+esc(zs(x.specialOnly))+'。八码实际中正码：'+esc(nums(x.hitNumbers))+'（五肖内 '+esc(nums(x.linkedNumberHits))+' / 五肖外 '+esc(nums(x.outsideNumberHits))+'）；五肖内实际已开、八码未选到的正码：'+esc(nums(x.normalMissing))+'。</p><small>五肖留档 '+esc(x.lxSaved)+'；八码留档 '+esc(x.normalSaved)+'。分别最后一次合格原始记录，不视为同一时刻。</small></article>').join('')+(rows.length?'':'<p>无可复盘配对；单项独立成绩不受影响。</p>')+'</details>';
}
function refresh(){try{
 if(typeof activeTab==='undefined'||!['lx','zm3','rev'].includes(activeTab)||typeof UP==='undefined')return;
 const box=document.getElementById('tabContent');if(!box)return;document.getElementById('combo-link179')?.remove();
 let x=null,caption='';
 if(activeTab!=='rev'&&!(typeof winCurOff==='function'&&winCurOff()>0)){
  const a=root.AppliedResearch137,ctx=typeof getPracticeContext==='function'?getPracticeContext():null;
  if(ctx&&a?.active('z3')&&a?.active('lx')){
   const nc=typeof appliedNormalContext137==='function'?appliedNormalContext137(ctx):ctx;
   const normal=typeof checkedAppliedNormal137==='function'?checkedAppliedNormal137(a.normal(nc),nc):a.normal(nc),link=a.linked(ctx);
   const strict=root.CombinationUI172?.context('lx');
   const lx=(link.groups||[]).filter(g=>valid(g,5,z=>Z.includes(z))&&(!ctx.lxValid||ctx.lxValid(g))&&(!strict||root.CombinationUI172.allowed(strict,g)))[0];
   const date=typeof recordDay160==='function'?recordDay160(ctx.meta.targetPeriod):null;
   x=compare(lx,normal.pool,date);caption='第'+ctx.meta.targetPeriod+'期｜两栏当前严格条件下的独立实选（同一期）';
  }
 }
 const all=typeof __DR_FULL!=='undefined'&&__DR_FULL?__DR_FULL:DR;
 const hist=verifiedRecords(UP.practice_forecasts||[],all,CUR_LOT);
 const h='<section id="combo-link179" class="card" style="border:2px solid #31917e;background:#fbfefe;line-height:1.65;font-size:12px"><b style="color:#166b60;font-size:15px">五连肖 × 三中三八码 · 关联核对</b>'+
 '<p>五连肖是七球生肖去重后整组核对；三中三只认六个正码中的具体号码。命中某肖可能仅来自特码，或八码未选中该肖实际开出的号码；五肖外也可能开正码。不会自动限制八码为五肖号码，也不会因重合而声称更高中奖率。</p>'+
 (activeTab==='rev'?'':caption?'<p style="color:#166b60">'+esc(caption)+'</p>'+present(x):'<p>当前处于历史回看、使用旧评分或缺少共同实选输出：仅显示真实留档复盘。</p>')+
 historyHtml(hist)+'<small>仅纳入同版本、两栏均有原始主组且可确定为开奖前的记录（原留档截止与21:30北京时间取较早者），不把开奖后重新计算计入准确率；各期只取各栏最后一次有效实选保存。</small></section>';
 const exact=document.getElementById('exact-combo-panel');(exact||box).insertAdjacentHTML(exact?'beforebegin':'afterbegin',h);
 }catch(err){console.error('[combo-link179]',err);}}
 const api={compare,verifiedRecords,present,historyHtml,refresh};root.ComboLink179=api;
 if(typeof module!=='undefined')module.exports=api;
 if(typeof document!=='undefined'){
  const install=()=>{const base=root.render;if(typeof base!=='function')return;root.render=function(){const r=base.apply(this,arguments);refresh();return r;};refresh();};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
 }
})(typeof window==='undefined'?globalThis:window);

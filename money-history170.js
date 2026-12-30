(function(root){'use strict';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=n=>String(n).padStart(2,'0'),p=n=>Number.isFinite(n)?(100*n).toFixed(1)+'%':'—',f=n=>Number.isFinite(n)?n.toFixed(1):'—',num=n=>Number.isFinite(n)?Math.round(n).toLocaleString('zh-CN'):'—';
const localAt=s=>{const n=Date.parse(s);return Number.isFinite(n)?new Date(n).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):String(s||'未注明')};
const keys=['size','parity','sumParity','farm','wave','zodiac'],labels=['大小','单双','合数单双','家野','波色','生肖'];
const directions={highest:'热度最高组',lowest:'热度最低组',middle:'中间组',tie:'并列，不硬判'};
function table(head,rows){return '<div style="overflow-x:auto"><table style="font-size:11px;width:100%;min-width:500px"><thead><tr>'+head.map(h=>'<th>'+E(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+E(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function w(rows,fn){let m=new Map();for(const r of rows){let v=fn(r);if(typeof v==='boolean')v=+v;if(!Number.isFinite(v))continue;if(!m.has(r.issue))m.set(r.issue,[]);m.get(r.issue).push(v);}let a=[...m.values()];return {value:a.length?a.reduce((sum,v)=>sum+v.reduce((s,x)=>s+x,0)/v.length,0)/a.length:null,n:a.length,samples:a.reduce((s,v)=>s+v.length,0)};}
function rate(rows,fn){return p(w(rows,fn).value);}
function bands(r,type){return type==='number'?[r.specialRank,r.specialRankLast]:[r.actualZodiacRank,r.actualZodiacRankLast];}
function inBand(r,type,a,b){let [l,h]=bands(r,type);return l>=a&&h<=b?1:h<a||l>b?0:null;}
function zBaseline(r,a,b){const gs=r.groups.zodiac;return gs.filter(x=>{const l=1+gs.filter(y=>y.amount>x.amount).length,h=gs.filter(y=>y.amount>=x.amount).length;return l>=a&&h<=b;}).reduce((s,x)=>s+x.count,0)/49;}
function summary(rows){
 const same=rows.filter(r=>r.topNumberZodiacMatchesGroupTop),diff=rows.filter(r=>!r.topNumberZodiacMatchesGroupTop),wb=(l,fn)=>w(l,fn),ranksData=[];
 for(const [type,b] of [['number',[[1,10],[11,39],[40,49]]],['zodiac',[[1,3],[4,9],[10,12]]]])for(const [a,c] of b)ranksData.push({label:(type==='number'?'特码号码':'实际特肖')+'第'+a+'–'+c+'名',actual:wb(rows,r=>inBand(r,type,a,c)),base:type==='number'?(c-a+1)/49:wb(rows,r=>inBand(r,type,a,c)==null?null:zBaseline(r,a,c)).value});
 const attrs=keys.map((k,i)=>{let make=metric=>{const valid=r=>r.directions[k][metric].direction!=='tie';return {hi:wb(rows,r=>valid(r)?r.directions[k][metric].direction==='highest':null),low:wb(rows,r=>valid(r)?r.directions[k][metric].direction==='lowest':null),mid:wb(rows,r=>valid(r)?r.directions[k][metric].direction==='middle':null),baseHigh:wb(rows,r=>valid(r)?r.directions[k][metric].highestRandom:null).value,baseLow:wb(rows,r=>valid(r)?r.directions[k][metric].lowestRandom:null).value};};return {label:labels[i],total:make('total'),mean:make('mean'),gap:wb(rows,r=>{let x=r.groups[k].map(g=>g.share);return 100*(Math.max(...x)-Math.min(...x));}).value};});
 return {n:w(rows,()=>1).n,snapshots:rows.length,same:w(rows,r=>r.topNumberZodiacMatchesGroupTop),numberRank:w(rows,r=>(r.specialRank+r.specialRankLast)/2),zodiacRank:w(rows,r=>(r.actualZodiacRank+r.actualZodiacRankLast)/2),numberHit:w(rows,r=>r.topNumberHit),numberZodiacHit:w(rows,r=>r.topNumberZodiacHit),numberZodiacBase:w(rows,r=>r.groups.zodiac.find(g=>g.value===r.topNumberZodiac)?.count/49),groupZodiacHit:w(rows,r=>r.groupTopZodiacHit),groupZodiacBase:w(rows,r=>r.groups.zodiac[0].count/49),sameRows:same,diffRows:diff,ranksData,attrs};
}
function histPanel(source){
 const d=root.MoneyHistory170Data;if(!d||d.scope!=='xa')return '<p>逐期金额资料尚未加载，不以榜名代替。</p>';
 const rows=d.rows.filter(r=>r.source===source&&r.lot==='xa');if(!rows.length)return '<p>该来源暂无符合口径的逐期全金额快照。</p>';
 const s=summary(rows),h1=s.attrs[1];let h='<section id="money-history170"><h4>历史总结：热度与实际特码／特肖</h4><p><b>'+E(source)+'站 '+s.n+'期，'+s.snapshots+'份完整快照</b>，每期先合并时刻再等权计算，不把同一期三次当三期开奖。</p>';
 h+='<p>① 特码开在号码榜平均第 <b>'+f(s.numberRank.value)+'</b> 名（均匀随机平均第25名）；特肖在12肖总热度榜平均第 <b>'+f(s.zodiacRank.value)+'</b> 名（名次越大越冷）。</p>';
 h+='<p>② 号码榜首所在生肖与生肖总量榜首相同 '+p(s.same.value)+'。号码榜首直接开特 '+p(s.numberHit.value)+'（随机2.04%）；号码榜首所属生肖开特 '+p(s.numberZodiacHit.value)+'（基准 '+p(s.numberZodiacBase.value)+'）；生肖总量榜首开特 '+p(s.groupZodiacHit.value)+'（基准 '+p(s.groupZodiacBase.value)+'）。</p>';
 h+='<p>③ 单双总量最高组与实际相同 '+p(h1.total.hi.value)+'，最低组 '+p(h1.total.low.value)+'；按单码均值校正后最高 '+p(h1.mean.hi.value)+'、最低 '+p(h1.mean.low.value)+'。两种口径变化就是号码数量偏差的影响；两站数据不能混算。所有样本的热度仍须视为未认证展示数值。</p>';
 h+=table(['实际排名段','观察命中','同范围随机基准','有效期'],s.ranksData.map(x=>[x.label,p(x.actual.value),p(x.base),x.actual.n]));
 h+=table(['属性','热度总量最高组命中','最低组命中','中间组命中','最高／最低随机','平均占比差'],s.attrs.map(a=>[a.label,p(a.total.hi.value),p(a.total.low.value),p(a.total.mid.value),p(a.total.baseHigh)+' / '+p(a.total.baseLow),f(a.gap)+'个百分点']));
 h+=table(['按单码均值校正','最高组命中','最低组命中','中间组命中','最高／最低随机'],s.attrs.map(a=>[a.label,p(a.mean.hi.value),p(a.mean.low.value),p(a.mean.mid.value),p(a.mean.baseHigh)+' / '+p(a.mean.baseLow)]));
 h+=table(['号码首肖与总量首肖','有效期／快照','号码首肖实际中特','总量首肖实际中特'],[['相同',s.sameRows],['不同',s.diffRows]].map(([label,rs])=>[label,w(rs,()=>1).n+'期/'+rs.length+'次',rate(rs,r=>r.topNumberZodiacHit),rate(rs,r=>r.groupTopZodiacHit)]));
 h+=table(['源站时间','期数','实际特码平均名次','实际特肖平均名次','号码首肖与总量首肖相同'],['19','20','21'].map(hour=>{let rs=rows.filter(r=>r.sourceStamp.slice(11,13)===hour);let v=summary(rs);return [hour+':00时段',v.n,f(v.numberRank.value),f(v.zodiacRank.value),p(v.same.value)];}));
 const aa=summary(d.rows.filter(r=>r.source==='A'&&r.lot==='xa')),bb=summary(d.rows.filter(r=>r.source==='B'&&r.lot==='xa'));
 h+='<div style="background:#f0f7ff;border:1px solid #bcd5ee;padding:8px"><b>两站综合总结（不混算期数）</b><p>号码热门前10中特：A '+p(aa.ranksData[0].actual.value)+'、B '+p(bb.ranksData[0].actual.value)+'，均接近随机20.4%；平均名次约'+f(aa.numberRank.value)+'／'+f(bb.numberRank.value)+'，未见稳定偏热或偏冷。</p><p>特肖总热度后3名：A '+p(aa.ranksData[5].actual.value)+'、B '+p(bb.ranksData[5].actual.value)+'，方向不同；不能认为冷门生肖必然更容易开特。</p><p>单号榜首所属肖与生肖总量榜首一致：A '+p(aa.same.value)+'、B '+p(bb.same.value)+'。单号和整肖是不同统计对象，原站生肖金额汇总本身不是独立投注信号。</p><p>大小、单双及合数单双热度两组平均相差仅约2–3个百分点，很多时刻近乎持平；按每码均值校正后，单双低热度组命中 A '+p(aa.attrs[1].mean.low.value)+'、B '+p(bb.attrs[1].mean.low.value)+'，并未在两站同时稳定超过基准。</p></div>';
 h+='<p style="background:#fff4d4;padding:6px;font-size:12px">结论：同一站的生肖热度可能只是49码对应生肖的合计，不是独立信息；反向比例要和同宽随机基准、样本规模以及A/B的稳定性一起看，不能把单期或较高排除率当成可预测规律。</p>';
 const by=new Map();for(const r of rows){if(!by.has(r.issue))by.set(r.issue,[]);by.get(r.issue).push(r);}
 h+='<details open><summary>展开逐期原始记录（'+by.size+'期，点击每期看原值）</summary>';
 for(const [issue,rr] of [...by].reverse()){let a=rr[0];h+='<details class="card" style="padding:6px;margin:6px 0"><summary>第'+E(issue%1000)+'期 '+E(a.day)+'｜实际特码 '+fmt(a.special)+' · '+E(a.actual.zodiac)+'肖｜'+rr.length+'份快照</summary>';
 for(const r of rr){h+='<p><b>源时间 '+E(r.sourceStamp.slice(11))+'</b> · 实采 '+E(localAt(r.collectedAt))+'（北京时间）<br>特码 '+fmt(r.special)+' 的当时热度第'+r.specialRank+'名'+(r.specialRankLast!==r.specialRank?'（并列至'+r.specialRankLast+'）':'')+'；特肖 '+E(r.actual.zodiac)+' 第'+r.actualZodiacRank+'名。号码榜首 '+fmt(r.topNumber)+'（'+E(r.topNumberZodiac)+'），生肖总量榜首 '+E(r.groups.zodiac[0].value)+(r.directZodiac?'，原站生肖首位 '+E(r.directZodiac[0].value):'，原站独立生肖数值缺失')+'。</p>';
 h+=table(['属性','原始热度占比（完整组）','实际特属性','总量方向','单码均值方向'],keys.map((k,i)=>[labels[i],r.groups[k].map(g=>g.value+' '+p(g.share)).join(' / '),r.actual[k],directions[r.directions[k].total.direction],directions[r.directions[k].mean.direction]]));
 h+='<small>特码原始热度 '+num(r.specialMoney)+' / 49码总计 '+num(r.displayTotal)+'；'+(r.regularSpacing?'金额近等差异常。':'未检出此类等差异常。')+(r.equalZodiacAmounts===true?' 两个生肖金额榜完全一致。':'')+'</small><hr>';
 }h+='</details>';}
 return h+'</details></section>';
}

function thirdPanel(lot){let h='<section id="third-heat170" class="card"><h3>第三方 · 中彩网特码热度排行榜</h3><p>独立来源，不混入A、B站。<a href="https://yyaaff018899.49018899gg.app:8450/ok.html" target="_blank" rel="noopener noreferrer">查看原站</a>。</p>';
 const list=(root.MoneyHistory170Data?.thirdSnapshots||[]).filter(x=>x.lot===lot&&x.source==='S3'&&x.numbers?.length===49).sort((a,b)=>Date.parse(b.capturedAt)-Date.parse(a.capturedAt));if(!list.length)return h+'<p>该彩种暂无已核验的第三方热度原值，不套用新澳榜单。</p></section>';
 const rec=list[0],third=rec.numbers.map(x=>[x.n,x.money]),snap={numbers:rec.numbers},a=root.MoneyAudit169?.groups(snap,rec.capturedAt.slice(0,10));
 h+='<p><b>'+E({xa:'新澳',la:'老澳',gc:'港彩'}[lot]||lot)+E(rec.issue%1000)+'期 · '+E(rec.capturedAt.slice(0,16).replace('T',' '))+' 北京时间实读</b>；页面时钟 '+E(rec.pageClock||'未显示')+'（不证明实际数据更新时间）。这是实际留档，不宣称已实时刷新。晚间自动试采尚待验证。</p>';
 if(a)h+=table(['属性','各组热度占比'],a.result.map((xs,i)=>[labels[i],xs.map(g=>g.key+' '+(100*g.share).toFixed(2)+'%').join(' / ')]));
 h+='<p>榜首三名：'+third.slice(0,3).map(([n,m],i)=>(i+1)+'名 '+fmt(n)+'（'+num(m)+'）').join('；')+'</p><details><summary>完整49码原始热度（点击展开）</summary>'+table(['名次','号码','生肖','显示热度'],third.map(([n,m],i)=>[i+1,fmt(n),root.DrawCalendar160?.zodiacFor(n,rec.capturedAt.slice(0,10))||'—',num(m)]))+'</details><small>第三方已存档 '+list.length+' 份完整快照；尚不足以统计历史关系或宣称真实投注总额。此处仅展示原始观察值，后续新快照独立追加。</small></section>';return h;
}
root.MoneyHistory170={summary,histPanel,thirdPanel};
})(typeof window==='undefined'?globalThis:window);

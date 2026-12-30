(function(root){'use strict';
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p=n=>Number.isFinite(n)?(n*100).toFixed(2)+'%':'—',nfmt=n=>Math.round(n).toLocaleString('zh-CN'),fmt=n=>String(n).padStart(2,'0');
const red=[1,2,7,8,12,13,18,19,23,24,29,30,34,35,40,45,46],blue=[3,4,9,10,14,15,20,25,26,31,36,37,41,42,47,48],zlist=[...'鼠牛虎兔龙蛇马羊猴鸡狗猪'],farm='牛马羊鸡狗猪';
const hist={
 A:{periods:27,snapshots:78,range:'308–310、340–363',total:[50.6,40.1,48.1,51.9,43.8,13.6],totalBase:[50.6,50.5,50.5,50.5,33.9,9.7],mean:[55.6,41.4,49.4,40.7,34.6,4.9],meanBase:[50.0,49.8,49.9,49.9,33.1,8.2],cold:[49.38,59.88,51.85,48.15,22.22,12.35],coldBase:[49.36,49.52,49.53,49.51,32.75,8.16]},
 B:{periods:22,snapshots:66,range:'340–357、360–363',total:[42.4,36.4,53.0,43.2,40.9,13.6],totalBase:[50.6,50.7,50.6,50.4,34.0,9.6],mean:[51.5,48.5,42.4,40.9,27.3,7.6],meanBase:[50.1,50.0,50.2,49.8,33.4,8.3],cold:[57.58,63.64,46.97,56.82,22.73,7.58],coldBase:[49.35,49.29,49.35,49.64,32.75,8.16]}
};
const names=['大小','单双','合数单双','家禽野兽','波色','生肖','五行','尾数'];
const elements={金:[4,5,12,13,26,27,34,35,42,43],木:[8,9,16,17,24,25,38,39,46,47],水:[1,14,15,22,23,30,31,44,45],火:[2,3,10,11,18,19,32,33,40,41,48,49],土:[6,7,20,21,28,29,36,37]};
const element=(n,day)=>{if(typeof day!=='string'||!/^2026-/.test(day)||day<'2026-02-17')return null;return Object.keys(elements).find(k=>elements[k].includes(n))||null;};
const wave=n=>red.includes(n)?'红波':blue.includes(n)?'蓝波':'绿波';
function digest(a){return a.result.map((xs,i)=>{if(!xs.length)return names[i]+'：映射待核';const hi=xs[0],lo=xs.at(-1),mean=xs.slice().sort((a,b)=>b.mean-a.mean),top=mean[0];return names[i]+'：'+(hi.total===lo.total?'总量并列':hi.key+' '+p(hi.share)+' ＞ '+lo.key+' '+p(lo.share)+'（差 '+((hi.share-lo.share)*100).toFixed(2)+'个百分点）')+'；每码均值最高 '+(mean.length>1&&mean[1].mean===top.mean?'并列':top.key);});}

function groups(snapshot,day){
 const arr=snapshot?.numbers;
 if(!Array.isArray(arr)||arr.length!==49||new Set(arr.map(x=>x?.n)).size!==49||!arr.every(x=>Number.isInteger(x?.n)&&x.n>=1&&x.n<=49&&typeof x.money==='number'&&Number.isFinite(x.money)&&x.money>=0))return null;
 const ranks=arr.slice().sort((a,b)=>b.money-a.money),total=ranks.reduce((s,x)=>s+x.money,0);
 if(!Number.isFinite(total)||total<=0)return null;
 const zg=n=>root.DrawCalendar160?.zodiacFor(n,day);
 const hasZ=ranks.every(x=>zlist.includes(zg(x.n)));
 const defs=[[n=>n<=24?'小':'大'],[n=>n%2?'单':'双'],[n=>(Math.floor(n/10)+n%10)%2?'合单':'合双'],[n=>farm.includes(zg(n))?'家禽':'野兽'],[wave],[zg],[n=>element(n,day)],[n=>(n%10)+'尾']];
 let result=defs.map(([f],i)=>{
  if((i===3||i===5)&&!hasZ)return [];if(i===6&&!element(1,day))return [];
  const g=new Map();for(const x of ranks){const key=f(x.n),o=g.get(key)||{key,count:0,total:0};o.count++;o.total+=x.money;g.set(key,o);}
  return [...g.values()].map(o=>({...o,share:o.total/total,mean:o.total/o.count,baseline:o.count/49})).sort((a,b)=>b.total-a.total);
 });
 let diffs=ranks.slice(1).map((x,i)=>ranks[i].money-x.money),regular=diffs.every(v=>Math.abs(v-diffs[0])<=2);
 const published=Array.isArray(snapshot.zodiacAmounts)?snapshot.zodiacAmounts:snapshot.zodiacs,validZ=Array.isArray(published)&&published.length===12&&new Set(published.map(x=>x?.z)).size===12&&published.every(x=>zlist.includes(x?.z)&&typeof x.money==='number'&&Number.isFinite(x.money)&&x.money>=0);
 const site=hasZ&&validZ?published.slice().sort((a,b)=>b.money-a.money):null,derived=result[5];
 return {ranks,total,result,regular,numberTop:ranks[0].n,numberTopZ:hasZ?zg(ranks[0].n):null,site,derivedTop:derived[0]?.key,siteTop:site?.[0]?.z,siteEqual:site?derived.every(x=>Math.abs(site.find(v=>v.z===x.key).money-x.total)<0.01):null};
}
function table(headers,rows){return '<div style="overflow-x:auto"><table style="font-size:11px;min-width:460px;width:100%"><thead><tr>'+headers.map(s=>'<th>'+E(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(s=>'<td>'+E(s)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function panel({snapshot,source,lot,issue,day,snapshots=[]}={}){
 const a=groups(snapshot,day),h=hist[source];let out='<section class="card" id="money-audit169"><h3>49码热度总量与属性核对</h3><p>以页面显示热度汇总，不等同于已核实的实际投注额。总量占比与单码均值分开，避免大小、单双、生肖组码数不同造成偏差；不作自动推荐或排除。</p>';
 if(!a)out+='<p>所选期号没有完整49个有效非零热度值，无法计算金额占比；不从名次补造数值。</p>';
 else{
  const rows=a.result.flatMap((list,i)=>list.map(x=>[names[i],x.key,x.count,nfmt(x.total),p(x.share),nfmt(x.mean)]));
  out+='<p>档案 '+E(issue)+'期 · '+E(snapshot.websiteUpdatedAt||snapshot.collectedAt||'未注明时间')+' · '+E(source)+'站总热度 '+nfmt(a.total)+'</p>';
  if(a.regular)out+='<p style="color:#a25c00;background:#fff4d4;padding:6px">⚠ 49个值几乎按等差间隔排列，可能由排名生成，不得当作真实市场投注金额。</p>';
  out+='<div style="background:#edf7f4;padding:8px;border-left:4px solid #188b75"><b>当前所选时点 · 热度观察结论</b><p>'+digest(a).map(E).join('<br>')+'</p><small>按每次所选快照重算，不把热度差异解释为未来概率。</small></div>';
  out+=table(['属性','组别','号码数','热度合计','占比','每码均值'],rows);
  const seen=new Set(),timeline=snapshots.filter(s=>s&&s.resultSeenAtCollection===false&&!s.reviewOnly&&!s.historicalRead&&Date.parse(s.collectedAt)&&!seen.has(s.websiteUpdatedAt||s.collectedAt)&&seen.add(s.websiteUpdatedAt||s.collectedAt)).map(s=>({s,a:groups(s,day)})).filter(x=>x.a);
  if(timeline.length){const last=timeline.slice().sort((a,b)=>Date.parse(b.s.collectedAt)-Date.parse(a.s.collectedAt))[0];out+='<div style="background:#edf5fd;padding:8px;border-left:4px solid #3d83c3"><b>本期最近真实留存 '+E(last.s.websiteUpdatedAt||last.s.collectedAt)+'</b><p>'+digest(last.a).map(E).join('<br>')+'</p><small>独立于上方所选历史时点；新档案读取成功后随快照更新。</small></div>';out+='<details><summary>本期留存时点占比变化（'+timeline.length+'次）</summary>'+table(['采集／源时间',...names],timeline.map(({s,a})=>[s.websiteUpdatedAt||s.collectedAt,...a.result.map(gs=>gs.map(g=>g.key+' '+p(g.share)).join(' / '))]))+'</details>';}
  if(!a.numberTopZ)out+='<p>当前日期生肖映射未校验，家野和生肖计算已跳过。</p>';
  else if(a.site){out+='<p>号码榜首 '+fmt(a.numberTop)+'（'+E(a.numberTopZ)+'肖）；按号码加总的生肖榜首 '+E(a.derivedTop)+'；站方生肖榜首 '+E(a.siteTop)+'。'+(a.siteEqual?'12个生肖金额均与按号码求和一致，不构成独立信号。':'金额存在差异，请对照原站。')+'</p>'+table(['生肖','号码热度合计','站方生肖热度'],a.result[5].map(x=>[x.key,nfmt(x.total),nfmt(a.site.find(v=>v.z===x.key).money)]));}
  else out+='<p>号码榜首 '+fmt(a.numberTop)+'（'+E(a.numberTopZ)+'肖）；号码汇总生肖榜首 '+E(a.derivedTop)+'，该快照没有完整独立生肖热度值。</p>';
 }
 if(lot==='xa'&&h){
  if(source==='B')out+='<p>363期原始例：19:00榜首17号（虎）1,726,437；虎肖总热度5,662,712只排第4，马肖7,112,919排第1。20:00虎肖升至第1；21:00榜首35号、虎肖回到第4。单号榜首和生肖汇总不是同一指标。</p>';
  out+='<h4>历史留档验证（截至2026-12-29）</h4><p>新澳'+E(source)+'站：'+h.periods+'期（'+E(h.range)+'），'+h.snapshots+'份19:00–21:30真实开奖前完整快照，按源更新时间去重、每期同等权重。全部'+h.snapshots+'份金额近等差；历史效果仅反映站内展示热度。独立生肖榜与号码汇总榜榜首一致 '+h.snapshots+'/'+h.snapshots+'；未显示独立信息量。'+(source==='B'?' B站单双和家野各一份总量并列，未记入热门对错。':'')+'</p>';
  out+=table(['属性','总量热门命中','同组随机','单码均值热门命中','同组随机','均值非热门命中','总量最低组命中 / 基准'],names.slice(0,6).map((s,i)=>[s,h.total[i].toFixed(1)+'%',h.totalBase[i].toFixed(1)+'%',h.mean[i].toFixed(1)+'%',h.meanBase[i].toFixed(1)+'%',(100-h.mean[i]).toFixed(1)+'%',h.cold[i].toFixed(1)+'% / '+h.coldBase[i].toFixed(1)+'%']));
  out+='<small>“非热门”对于波色和生肖包含其他多组，并不等于冷门最后一名。固定历史核验样本，不是实时重算；缺失不得补填。冷热、单期反向或高表面排除率均不能证明预测可靠。</small>';
 }else out+='<p>此彩种尚未完成同口径的全金额历史校验；不套用新澳数据。</p>';
 return out+'</section>';
}
const api={groups,panel,historical:hist,names,digest,element,wave};root.MoneyAudit169=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);

(function(root){'use strict';
const F=root.FourSource166,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),states=new Map();let saving=false,actionRows=[],autoRecords=[],autoStatus='尚未读取已采集快照',autoLoading=false,lastFetch=0;
const ctx=()=> (root.PrivateSync?.owner||'local')+':'+CUR_LOT;
function nextIssue(){return DrawCalendar160.issue(NEXT);}
function state(){const k=ctx();if(!states.has(k))states.set(k,{source:'S1',drafts:{},mode:'pre',message:'',view:nextIssue()});return states.get(k);}
function draft(){const st=state();return st.drafts[st.source]||(st.drafts[st.source]={raw:'',year:Math.floor(nextIssue()/1000),period:nextIssue()%1000,preview:null});}
function rows(){return (typeof __winActive!=='undefined'&&__winActive&&typeof __DR_FULL!=='undefined'&&__DR_FULL)||DR||[];}
function manualRecords(){return Array.isArray(UP.fourSources166)?UP.fourSources166:[];}
function records(){return manualRecords().concat(CUR_LOT==='xa'?autoRecords:[]);}
async function loadAuto(force=false){if(autoLoading||(!force&&lastFetch))return;autoLoading=true;lastFetch=Date.now();autoStatus='正在读取既有采集快照';try{const response=await fetch('prediction-source-cache.json?fs166='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(11000)});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();if(!Array.isArray(data.sources))throw Error('快照格式异常');autoRecords=F.mergeAuto(autoRecords,F.fromCache(data));autoStatus='已归栏 '+autoRecords.length+' 份原站快照（自动档案，仍可查看原值核对）';}catch(err){autoStatus='读取已采集快照失败；保留此前档案：'+err.message;}finally{autoLoading=false;if(['img','external'].includes(activeTab))render();}}
function attr(n,date,key){const z=DrawCalendar160.zodiacFor(n,date);switch(key){case'zodiac':return z;case'family':return z?('鼠虎兔龙蛇猴'.includes(z)?'野':'家'):null;case'wave':return gwv(n);case'element':return gwx(n,date);case'size':return gsz(n);case'parity':return gpar(n);case'sumParity':return ghe(n).replace('合','');case'tail':return n%10;case'head':return Math.floor(n/10);default:return null;}}
const ratio=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—',rate=n=>n==null?'—':(n*100).toFixed(1)+'%';
function fieldFmt(key,v){return F.defs[key]?.kind==='digit'?String(v):F.fmt(v);}
function fieldText(f){const g=f.groups.map((x,i)=>F.defs[f.key].group?(f.key==='tail3'?'尾数范围':'第'+(i+1)+'组')+'：'+x.map(v=>fieldFmt(f.key,v)).join('、'):x.map(v=>fieldFmt(f.key,v)).join('、'));return g.join('；');}
function currentRecordPanel(st){const issue=Number(st.view)||nextIssue(),actual=F.drawMap(rows()).map.get(issue),x=F.intersection(records(),CUR_LOT,issue);
 const selected=F.selected(records(),CUR_LOT).filter(v=>v.r.targetPeriod===issue);actionRows=selected;
 let h='<h4>同期三网交集 · '+issue+'</h4><label>查看期号 <input data-fs166-view type="number" value="'+issue+'" style="width:112px"></label> <button data-fs166="view">查看</button> <button type="button" data-fs166="current">查看本期 '+nextIssue()+'期</button>';
 if(!x.ready)h+='<p>未生成：'+esc(F.S[x.missing]?.label||'资料')+'缺失、数量不符或有冲突。不会采用其他期的旧数据。</p>';
 else h+='<p>三站号码数：'+x.pools.map(p=>p.length).join(' / ')+'；交集 '+x.all.length+' 个</p><p style="font-size:15px;color:#176c52"><b>'+esc(x.all.map(F.fmt).join('、')||'无交集')+'</b></p><button data-fs166="copy-intersection">复制交集</button>'+(actual?'<p>实际特码 '+F.fmt(actual.t)+' · '+(x.all.includes(actual.t)?'交集包含该特码':'交集未包含该特码')+'（复盘记录）</p>':'<p>等待本期开奖结果</p>');
 const ix=F.intersectionAudit(records(),rows(),CUR_LOT).filter(e=>st.mode!=='pre'||e.preDraw),ixHit=ix.filter(e=>e.hit).length;
 if(ix.length)h+='<p>三网交集历史：'+ix.length+'期，包含实际特码 '+ixHit+'期（'+ratio(ixHit,ix.length)+'），未包含 '+(ix.length-ixHit)+'期；平均同范围随机包含 '+rate(ix.reduce((a,e)=>a+e.baseline,0)/ix.length)+'。</p>';else h+='<p>暂无可结算的三站同期历史样本。</p>';
 for(const id of Object.keys(F.S)){const ss=selected.filter(x=>x.r.source===id);h+='<details style="border-top:1px solid #ccc;margin:5px 0"><summary>'+esc(F.S[id].label)+' · '+ss.length+'栏'+(ss.some(x=>x.conflict)?' ⚠ 内容冲突':'')+'</summary>';
 if(!ss.length)h+='<p>本期尚无可核对正文留档</p>';if(id==='S4'){for(const k of ['fiveNo','riddle'])if(!ss.some(e=>e.f.key===k))h+='<p>'+esc(F.defs[k].label)+'：本期尚未取得可靠正文。</p>';}
 for(const e of ss)h+='<p><b>'+esc(e.f.label)+'</b> '+(e.f.action==='exclude'?'（原站排除）':'')+'：'+esc(fieldText(e.f)).replace(/\n/g,'<br>')+(e.f.key==='riddle'?'<br><small>以上为源站原文及可取得的解说；没有明示的解意不补猜，不作为预测证据。</small>':'')+' <small>'+esc(e.r.origin==='auto'?'自动采集 '+new Date(e.r.capturedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}):'手工确认 '+new Date(e.r.capturedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}))+'</small>'+(e.conflict?' · 内容冲突，不参与统计':'')+(e.f.warnings.length?' · '+esc(e.f.warnings.join('；')):'')+'</p>'+fieldControls(e,selected.indexOf(e),issue);
 h+='</details>';}
 return h;
}
function eligible(e){return !e.conflict&&!e.f.warnings.length&&e.r.targetPeriod===nextIssue()&&CUR_LOT===e.r.lot&&e.preDraw&&!F.drawMap(rows()).map.has(e.r.targetPeriod)&&(!window.winCurOff||winCurOff()===0);}
function fieldControls(e,i,issue){const f=e.f,ok=eligible(e),d=ok?'':' disabled aria-disabled="true"',b=(op,label,guard=false)=>'<button type="button" data-fs166="'+op+'" data-fs166-row="'+i+'"'+(guard?d:'')+'>'+label+'</button>';let h='<div style="display:flex;gap:5px;flex-wrap:wrap;margin:0 0 8px">'+b('copy-field','📋 复制原值')+b('fill-field','📝 粘贴至录入框');
 if(f.key==='lx3'&&f.groups.length===6)h+=b('apply-lx','✅ 应用到连肖（六组，每组≤2肖）',true)+b('undo-lx','撤销本期应用');
 if(f.key==='zodiac'&&f.groups.length===1&&f.groups[0].length===9)h+=b('apply-nine','🐉 设为本期九肖排列',true);
 if(f.key==='fiveNo')h+=b('apply-five-normal','应用到正码排除',true)+b('apply-five-special','应用到特码排除',true)+b('undo-five','撤销本期应用');
 return h+'</div>'+((['lx3','fiveNo'].includes(f.key)&&!ok)?'<small>仅供复盘：当前预测期为'+nextIssue()+'期，历史、开奖后、冲突或不完整资料不可应用。</small>':'');}
function sourceApply(e,op){
 if(!e||!eligible(e))throw Error('只可应用当前预测期、未开奖的完整资料');
 if(op==='apply-nine'){const zs=e.f.groups[0];if(e.f.key!=='zodiac'||zs.length!==9||new Set(zs).size!==9||zs.some(z=>!ZODS.includes(z)))throw Error('仅可采用真实九肖原排列');if(UP.lx9_seq1_period===NEXT&&(UP.lx9_seq1||[]).length===9&&UP.lx9_seq1.join('')!==zs.join(''))throw Error('本期已有不同九肖排列，先在连肖栏核对或清空原排列');UP.lx9_seq1=zs.slice();UP.lx9_seq1_period=NEXT;saveData({preferencesOnly:true});return '已设为本期九肖，保留原站顺序：'+zs.join('、');}
 const key=op==='apply-lx'?'lx_grp_limits':op==='apply-five-normal'?'zm3_excl_nums':'te_excl_nums',old=Array.isArray(UP[key])?UP[key].slice():[],ledger=UP.fourApplied167||(UP.fourApplied167=[]);
 const values=op==='apply-lx'?F.groupRules(e.f):e.f.groups[0].slice(),eq=op==='apply-lx'?F.groupEqual:(a,b)=>a===b;
 const added=values.filter(v=>!old.some(x=>eq(x,v)));if(added.length){UP[key]=old.concat(added);ledger.push({source:'S4',issue:e.r.targetPeriod,key,added,at:new Date().toISOString()});saveData({preferencesOnly:true});}
 return added.length?'已新增 '+added.length+(op==='apply-lx'?' 组限制（每组最多2肖）':' 个排除号码')+'，已有手工条件不变。':'原有相同条件已存在，无需重复应用。';
}
function expireApplied(){if(typeof CUR_LOT==='undefined'||typeof NEXT==='undefined'||typeof UP==='undefined'||typeof winCurOff==='function'&&winCurOff()>0)return;const issue=nextIssue();if(!Number.isInteger(issue))return;const ledger=UP.fourApplied167||[],stale=ledger.filter(r=>r.issue!==issue);if(!stale.length)return;for(const r of stale){if(!['lx_grp_limits','zm3_excl_nums','te_excl_nums'].includes(r.key)||!Array.isArray(r.added))continue;const eq=r.key==='lx_grp_limits'?F.groupEqual:(a,b)=>a===b;UP[r.key]=(UP[r.key]||[]).filter(x=>!r.added.some(v=>eq(v,x)));}UP.fourApplied167=ledger.filter(r=>r.issue===issue);saveData({preferencesOnly:true});}
function undoSource(e,op){if(!e||e.r.targetPeriod!==nextIssue())throw Error('仅撤销本期应用，历史资料不变');const keys=op==='undo-lx'?['lx_grp_limits']:['zm3_excl_nums','te_excl_nums'],ledger=UP.fourApplied167||[];let n=0;for(const r of ledger.filter(x=>x.issue===e.r.targetPeriod&&keys.includes(x.key))){const old=UP[r.key]||[],eq=r.key==='lx_grp_limits'?F.groupEqual:(a,b)=>a===b;UP[r.key]=old.filter(x=>!r.added.some(v=>eq(x,v)));n+=old.length-UP[r.key].length;} UP.fourApplied167=ledger.filter(x=>!(x.issue===e.r.targetPeriod&&keys.includes(x.key)));saveData({preferencesOnly:true});return n?'已撤销第四站新增 '+n+' 项，原有条件保留。':'本期没有可撤销的新增条件。';}
function scoreCard(g,mode){const ev=mode==='pre'?g.events.filter(e=>e.preDraw):g.events,group=F.defs[g.key].group,history=g.events.filter(e=>!e.preDraw).length;
 let h='<article style="padding:7px;border:1px solid #b8c8c1;border-radius:6px;margin:7px 0"><b>'+esc(F.S[g.source].label)+' · '+esc(g.label)+(g.action==='exclude'?'（原站排除）':'')+'</b><p>有效 '+ev.length+' 期 · 待开奖 '+g.pending+' · 回填 '+history+' · 冲突 '+g.conflict+' · 数量异常 '+g.incomplete+' · 映射待核 '+g.unmapped+'</p>';
 if(ev.length){
  if(g.key==='fiveNo'){const nz=ev.filter(e=>e.normalZero).length,sz=ev.filter(e=>!e.specialHit).length,az=ev.filter(e=>e.allZero).length;h+='<p>六正码全部未出 '+nz+'/'+ev.length+'（'+ratio(nz,ev.length)+'）；特码未出 '+sz+'/'+ev.length+'（'+ratio(sz,ev.length)+'）；七球均未出 '+az+'/'+ev.length+'（'+ratio(az,ev.length)+'）。正码误中次数分开记，不自动排除。</p>';}
  else if(group){
   const count=ev.reduce((s,e)=>s+e.groupCount,0),full=ev.reduce((s,e)=>s+e.full,0),zero=ev.reduce((s,e)=>s+e.zero,0),whole=g.key==='tail3'?ev:ev.filter(e=>e.complete6);
   h+='<p>'+(g.key==='tail3'?'尾数范围达到3尾':'逐组完整命中')+' '+full+'/'+count+'（'+ratio(full,count)+'） · 完全未出组 '+zero+'/'+count+'；'+(g.key==='tail3'?'有组命中期':'六组至少一组命中')+' '+whole.filter(e=>e.full>0).length+'/'+whole.length+' 期，全部组未达标 '+whole.filter(e=>!e.full).length+'/'+whole.length+' 期。</p>';
   h+='<p style="font-size:11px">三中二与三连尾主统计六个正码；三连尾保留原尾数范围，另显示含特码结果；三连肖统计七球生肖去重。未达标不等于三个都没出。</p>';
  }else{
   const pass=ev.filter(e=>e.pass).length,bs=ev.filter(e=>e.baseline!==null),base=bs.length?bs.reduce((s,e)=>s+e.baseline,0)/bs.length:null;
   h+='<p>'+(g.action==='exclude'?'排除未误中':'资料命中')+' '+pass+'/'+ev.length+'（'+ratio(pass,ev.length)+'） · '+(g.action==='exclude'?'误中':'未中')+' '+(ev.length-pass)+'期 · 同范围随机基准 '+rate(base)+'</p>';
  }
  h+='<details><summary>逐期明细（最近20期）</summary>'+ev.slice().sort((a,b)=>b.issue-a.issue).slice(0,20).map(e=>{
   const info=g.key==='fiveNo'?'原站5码 '+e.groups[0].map(F.fmt).join('、')+' · 正码实际出现 '+(e.normalHits.map(F.fmt).join('、')||'无')+' · 特码 '+(e.specialHit?'出现':'未出现'):group?e.groups.map((gg,i)=>'第'+(i+1)+'组 '+gg.map(v=>fieldFmt(g.key,v)).join('、')+' 中'+e.hits[i]+'个'+(e.extra?'（含特 '+e.extra[i]+'）':'')).join('；'):'公布值 '+e.groups[0].map(v=>fieldFmt(g.key,v)).join('、')+' · 实际 '+fieldFmt(g.key,e.actual)+' · '+(e.pass?'符合':'不符合');
   return '<p style="font-size:12px">'+e.issue+'期 '+(e.preDraw?'开奖前留档':'历史回填')+'<br>'+esc(info)+(e.warnings.length?' · '+esc(e.warnings.join('；')):'')+'</p>';
  }).join('')+'</details>';
 }
 return h+'</article>';}
function panel(){const st=state(),d=draft(),pr=d.preview;if(CUR_LOT==='xa'&&!lastFetch&&!autoLoading)setTimeout(()=>loadAuto(false),0);
 let h='<section class="card" id="four-source-166" style="line-height:1.5;overflow-wrap:anywhere"><h3 style="color:#176c52">🗂 四站资料分栏／逐期留档</h3><p>自动读取现有采集程序的原站快照，按实际采集时间和期号留档。某站未取得正文时明确缺失；可复制原分组、粘贴补录，并将第四站同期期数的三连肖逐组设为最多2肖。应用与原站命中统计分开。</p><p><button data-fs166="refresh-auto" '+(autoLoading?'disabled':'')+'>刷新已采集资料</button> <small>'+esc(CUR_LOT==='xa'?autoStatus:'自动四站资料仅归新澳；其他彩种仅人工入档')+'</small></p><p><label>来源 <select data-fs166-source style="max-width:100%">'+Object.entries(F.S).map(([id,v])=>'<option value="'+id+'" '+(id===st.source?'selected':'')+'>'+esc(v.label)+'</option>').join('')+'</select></label> <a href="'+esc(F.S[st.source].url)+'" target="_blank" rel="noreferrer noopener">打开源站</a></p><p><label>年 <input data-fs166-year type="number" value="'+esc(d.year)+'" min="2025" max="2099" style="width:85px"></label> <label>期 <input data-fs166-period type="number" value="'+esc(d.period)+'" min="1" max="366" style="width:72px"></label> · 当前彩种 '+esc(LOTTERIES[CUR_LOT].name||CUR_LOT)+'</p><textarea data-fs166-raw rows="6" placeholder="请粘贴一站资料，需有明确期号，如2026-363；每栏一行，组合每组另起一行。" style="width:100%;box-sizing:border-box">'+esc(d.raw)+'</textarea><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" data-fs166="preview">自动归栏预览</button><button type="button" data-fs166="clear">清空待核对</button></div><p id="fs166-message" role="status" aria-live="polite" style="color:#176c52">'+esc(st.message)+'</p>';
 if(pr){h+='<p><b>提取 '+pr.fields.length+' 栏 · '+(pr.found?'期号已匹配':'期号未匹配')+'</b></p>';
  for(const f of pr.fields)h+='<p style="border-bottom:1px solid #ddd;padding:3px"><b>'+esc(f.label)+'</b>：'+esc(fieldText(f))+(f.warnings.length?'<br><small style="color:#a64b00">'+esc(f.warnings.join('；'))+'</small>':'')+'</p>';
  for(const w of pr.warnings)h+='<p style="color:#a64b00;font-size:12px">'+esc(w)+'</p>';
  if(pr.found&&pr.fields.length)h+='<button type="button" data-fs166="save" '+(saving?'disabled':'')+'>核对正确，确认入档</button> <small>保存后保留原期，不自动使用任何排除。</small>';
 }
 h+='<hr>'+currentRecordPanel(st)+'<hr><h4>各来源独立准确率</h4><div style="display:flex;gap:5px;flex-wrap:wrap"><button data-fs166="pre" '+(st.mode==='pre'?'disabled':'')+'>开奖前留档</button><button data-fs166="all" '+(st.mode==='all'?'disabled':'')+'>全部样本（含回填）</button></div><p style="font-size:11px">人工确认 '+manualRecords().length+' 份；自动原文档案 '+(CUR_LOT==='xa'?autoRecords.length:0)+' 份。重复内容不会重复计数；冲突、缺档不作为命中或未中。</p>';
 const stats=F.audit(records(),rows(),CUR_LOT,attr).sort((a,b)=>Object.keys(F.defs).indexOf(a.key)-Object.keys(F.defs).indexOf(b.key)||a.source.localeCompare(b.source));h+=stats.length?stats.map(g=>scoreCard(g,st.mode)).join(''):'<p>尚无可复盘资料，先保存源站当前期资料。</p>';
 return h+'</section>';
}
function say(s){state().message=s;const el=document.getElementById('fs166-message');if(el)el.textContent=s;if(typeof showClickFeedback==='function')showClickFeedback(s);}
function rerender166(focusDraft=false){const opened=[...document.querySelectorAll('#four-source-166 details')].filter(el=>el.open).map(el=>el.querySelector('summary')?.textContent);render();for(const el of document.querySelectorAll('#four-source-166 details'))if(opened.includes(el.querySelector('summary')?.textContent))el.open=true;if(focusDraft){const input=document.querySelector('[data-fs166-raw]');if(input){input.scrollIntoView({block:'center',behavior:'auto'});input.focus({preventScroll:true});}}}
document.addEventListener('input',e=>{if(!e.target.matches('[data-fs166-raw],[data-fs166-year],[data-fs166-period]'))return;const d=draft();if(e.target.matches('[data-fs166-raw]'))d.raw=e.target.value;else if(e.target.matches('[data-fs166-year]'))d.year=Number(e.target.value);else if(e.target.matches('[data-fs166-period]'))d.period=Number(e.target.value);else return;d.preview=null;const b=document.querySelector('[data-fs166=save]');if(b)b.disabled=true;});
document.addEventListener('change',e=>{if(!e.target.matches('[data-fs166-source]'))return;state().source=e.target.value;state().message='';render();});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-fs166]');if(!b)return;const st=state(),d=draft(),op=b.dataset.fs166;
 if(['copy-field','fill-field','apply-lx','apply-five-normal','apply-five-special','apply-nine','undo-lx','undo-five'].includes(op)){
  try{const item=actionRows[Number(b.dataset.fs166Row)];if(!item)throw Error('请刷新后重新选择资料');
   if(op==='copy-field'){const val=F.ruleCopy(item.f);try{await navigator.clipboard.writeText(val);say('已复制原值，原始分组保留。');}catch{st.source=item.r.source;const dd=draft();dd.year=Math.floor(item.r.targetPeriod/1000);dd.period=item.r.targetPeriod%1000;dd.raw=val;dd.preview=null;rerender166(true);say('剪贴板不可用，已放入录入框，长按选择复制');}return;}
   if(op==='fill-field'){st.source=item.r.source;const dd=draft();dd.year=Math.floor(item.r.targetPeriod/1000);dd.period=item.r.targetPeriod%1000;const f=item.f;dd.raw=dd.year+'-'+dd.period+'\n'+f.label+'：'+(F.defs[f.key].group?f.groups.map(g=>g.map(v=>fieldFmt(f.key,v)).join(' ')).join('；'):f.groups[0].map(v=>fieldFmt(f.key,v)).join(' '));dd.preview=null;rerender166(true);say('已粘贴原始资料，可再次核对。');return;}
   const msg=op.startsWith('undo')?undoSource(item,op):sourceApply(item,op);rerender166();say(msg);
  }catch(err){say(err.message);}return;
 }
 if(op==='refresh-auto'){if(CUR_LOT!=='xa'){say('四站自动来源是新澳，请切换新澳后刷新');return;}await loadAuto(true);return;}
 if(op==='copy-intersection'){const x=F.intersection(records(),CUR_LOT,Number(st.view)||nextIssue());if(!x.ready){say('缺少同期完整资料');return;}const value=x.all.map(F.fmt).join('、');try{await navigator.clipboard.writeText(value);say('已复制交集');}catch{say('无法直接复制，请长按交集号码复制');}return;}
 if(op==='clear'){d.raw='';d.preview=null;st.message='待入档文字已清空，历史保持不变';render();return;}
 if(op==='current'){st.view=nextIssue();render();return;}
 if(op==='view'){const n=Number(document.querySelector('[data-fs166-view]')?.value);if(!DrawCalendar160.validIssue(n)){say('请输入完整期号，例如2026363');return;}st.view=n;render();return;}
 if(op==='pre'||op==='all'){st.mode=op;render();return;}
 if(op==='preview'){try{const raw=document.querySelector('[data-fs166-raw]')?.value||'';if(!raw.trim())throw Error('请粘贴原站正文或已识别文字');if(raw.length>80000)throw Error('文字过长，请按期或栏目分段');d.raw=raw;d.preview=F.parse(raw,st.source,d.year*1000+d.period);st.message='请逐栏核对原资料。未明确识别的项目不会自动补猜。';render();}catch(err){d.preview=null;say(err.message);}return;}
 if(op!=='save'||saving)return;
 if(typeof winCurOff==='function'&&winCurOff()>0){say('请回到最新期界面再入档');return;}
 if(!d.preview){say('请先预览');return;}const lot=CUR_LOT,up=UP,k=ctx(),next=nextIssue(),target=d.preview.issue;
 try{const past=rows(),settled=past.some(r=>DrawCalendar160.issue(r.p,r.d||r.date)===target);let day=null;try{if(target===next)day=pToDate(DrawCalendar160.recordKey(target));}catch{}
 const record=F.make(d.preview,lot,{raw:d.raw,next,day,settled});saving=true;const prior=manualRecords();up.fourSources166=RecordVault.mergeField('fourSources166',prior,[record]);await RecordVault.persist(lot,up);
 if(ctx()!==k||UP!==up)throw Error('账户或彩种已变更，返回原彩种核查存档');
 saveData();d.raw='';d.preview=null;st.view=target;st.message='已确认留档 '+target+'期；旧期和其他来源没有被覆盖。';render();
 }catch(err){say(err.message);}finally{saving=false;document.querySelectorAll('[data-fs166=save]').forEach(el=>el.disabled=false);}
});
root.FourSourceUI166={panel,expireApplied};
})(window);

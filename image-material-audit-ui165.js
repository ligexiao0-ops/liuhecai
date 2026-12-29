(function(root){'use strict';
const A=root.ImageMaterialAudit165,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const drafts=new Map();let saving=false;
function scope(){return (root.PrivateSync?.owner||'local')+':'+CUR_LOT;}
function state(){const k=scope();if(!drafts.has(k))drafts.set(k,{input:'',docs:[],origin:'paste',message:'',mode:'pre',source:'',expected:null});return drafts.get(k);}
function actualRows(){return (typeof __winActive!=='undefined'&&__winActive&&typeof __DR_FULL!=='undefined'&&__DR_FULL)||DR||[];}
function issue(){return DrawCalendar160.issue(NEXT);}
function year(){return Math.floor(issue()/1000)||new Date().getFullYear();}
function currentRecords(){return Array.isArray(UP.imageMaterial165)?UP.imageMaterial165:[];}
function setMessage(s){state().message=s;const el=document.getElementById('audit165-message');if(el)el.textContent=s;}
function open(raw,expected,origin='image'){const d=state();d.input=String(raw||'');d.origin=origin;d.expected=Number(expected)||null;d.source='';d.message='';d.docs=[];preview(d);render();requestAnimationFrame(()=>document.getElementById('image-material-165')?.scrollIntoView({block:'start'}));}
function preview(d){try{d.docs=A.fromInput(d.input).map(o=>({...o,detectedYear:o.year,detectedPeriod:o.period,source:o.source||d.source||'',year:o.year||year(),period:o.period||(d.expected?d.expected%1000:issue()%1000)}));d.message='已分栏提取。核对原图、彩种和期号后再入档；未识别的栏目不会自动猜测。';}catch(e){d.docs=[];d.message=e.message;}}
const pct=(n,d)=>d?((n/d)*100).toFixed(1)+'%':'—',rate=n=>n===null?'—':(n*100).toFixed(1)+'%';
function statsCard(g,mode){const ev=mode==='pre'?g.events.filter(e=>e.preDraw):g.events,st=A.summary(ev,g.type),special=g.type==='special',zodiac=g.type==='zodiac',normal=!special&&!zodiac;
 const hist=g.events.filter(e=>!e.preDraw).length;
 let h='<article style="padding:8px;border:1px solid #b8c8c1;border-radius:7px;margin-top:8px"><b>'+esc(g.source)+' · '+esc(g.label)+(g.nth>1?'（第'+g.nth+'栏）':'')+'</b><p>有效样本 '+st.n+' 期 · 待开奖 '+g.pending+' · 回填 '+hist+' · 冲突 '+g.conflicts+' · 原标注数量异常 '+g.incomplete+'</p>';
 if(st.n){
  if(special)h+='<p>💠 特码命中 '+st.specialHit+'/'+st.specialN+'（'+pct(st.specialHit,st.specialN)+'）｜未中 '+st.zero+'/'+st.n+'（'+pct(st.zero,st.n)+'）｜随机同码量未中 '+rate(st.baselineZero)+'</p>';
  else{
   const label=zodiac?'七球去重生肖':'六个正码';
   h+='<p>'+label+'：全部未出 '+st.zero+'/'+st.n+'（'+pct(st.zero,st.n)+'） · 命中至少一个 '+st.miss+'/'+st.n+'（'+pct(st.miss,st.n)+'）';
   if(normal)h+=' · 同码量随机全部未出 '+rate(st.baselineZero);h+='</p><p>命中数量分布：'+st.distribution.map((c,i)=>c?((i===6&&zodiac?'6及以上':i)+'中：'+c+'期'):'').filter(Boolean).join(' · ')+'</p>';
   if(g.type==='both')h+='<p>另计特码：'+st.specialHit+'/'+st.specialN+'（'+pct(st.specialHit,st.specialN)+'）</p>';
  }
  if(!special&&st.fullN)h+='<p>完整命中 '+st.full+'/'+st.fullN+'（'+pct(st.full,st.fullN)+'）'+(st.baselineFull!==null?' · 同码量随机 '+rate(st.baselineFull):'')+'</p>';
  if(!special&&normal)h+='<p style="font-size:11px;color:#666">“全部未出”是零命中期数；任何一个正码出现都计为误杀期。完整命中按玩法要求，数量异常不算完整组合。</p>';
  h+='<details><summary>逐期开奖核对（最近30期）</summary>'+ev.slice().sort((a,b)=>b.issue-a.issue).slice(0,30).map(e=>'<p style="font-size:12px">'+e.issue+'期 '+(e.preDraw?'开奖前确认':'回填')+' · 原栏 '+esc(e.pool.map(A.fmt).join(' '))+' · '+(special?'特码'+(e.special?'命中':'未中'):'命中 '+e.hits.length+'（'+esc(e.hits.map(A.fmt).join(' ')||'无')+'）')+(g.type==='both'?' · 特码'+(e.special?'命中':'未中'):'')+(!e.complete?' · 数量异常':'')+'</p>').join('')+'</details>';
 }
 return h+'</article>';}
function panel(){const d=state(),groups=A.audit(currentRecords(),actualRows(),CUR_LOT);
 let h='<section class="card" id="image-material-165" style="margin:10px 0;line-height:1.5;overflow-wrap:anywhere"><h3 style="color:#176c52">📋 图纸资料准确率 · 按来源／栏目／期号</h3><p>上传图片后用原有OCR，再点“分栏核对并入档”；也可将聊天中AI视觉识别的整段文字或JSON一次粘贴，不必逐号码录入。</p><p style="color:#8a4d08;font-size:12px">当前站内识别仍是本地OCR，尚未接通在线视觉模型；图片不会被发送到其他服务。所有栏目必须核对后入档，不会自动修改排除设置。</p><textarea id="audit165-input" rows="5" style="width:100%;box-sizing:border-box" placeholder="粘贴含资料标题、期号、各栏目的一整段识别文字，或结构化JSON">'+esc(d.input)+'</textarea><div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0"><button type="button" data-audit165="preview">分栏提取预览</button><button type="button" data-audit165="file">导入AI识别JSON</button><input type="file" id="audit165-file" hidden accept=".json,application/json"><button type="button" data-audit165="clear">清空待核对内容</button></div><p id="audit165-message" style="color:#176c52">'+esc(d.message)+'</p>';
 d.docs.forEach((doc,i)=>{h+='<article style="border:1px solid #b8c8c1;padding:8px;margin:8px 0;border-radius:7px" data-audit165-doc="'+i+'"><p><label>资料名称 <input data-audit165-field="source" value="'+esc(doc._source??doc.source)+'" placeholder="填写原资料名称" maxlength="80" style="max-width:100%"></label></p><p><label>年 <input data-audit165-field="year" type="number" min="2025" max="2099" value="'+esc(doc._year??doc.year)+'" style="width:85px"></label> <label>期 <input data-audit165-field="period" type="number" min="1" max="366" value="'+esc(doc._period??doc.period)+'" style="width:75px"></label></p>';
 if(d.expected&&doc.period!==d.expected%1000)h+='<p style="color:#b12828">原图期号与上传时所选期号不同，请核对后重新上传或改正确期号，不能自动入错期。</p>';
 for(const f of doc.fields)h+='<p style="padding:4px;border-bottom:1px solid #ddd"><b>'+esc(f.label)+(f.nth>1?' 第'+f.nth+'栏':'')+'：</b>'+esc(f.raw.map(A.fmt).join('、'))+(f.warnings.length?'<br><small style="color:#a64b00">'+esc(f.warnings.join('；'))+'</small>':'')+'</p>';
 for(const w of doc.warnings)h+='<p style="color:#a64b00;font-size:12px">'+esc(w)+'</p>';
 h+='</article>';});
 if(d.docs.length)h+='<button type="button" data-audit165="save" '+(saving?'disabled':'')+'>确认资料无误，独立入档</button> <small>发现错误请先编辑上方整段文字，再分栏预览。</small>';
 h+='<hr><h4>已核对资料 '+currentRecords().length+' 份｜'+groups.length+' 个独立栏目</h4><div style="display:flex;gap:5px;flex-wrap:wrap"><button type="button" data-audit165="pre" '+(d.mode==='pre'?'disabled':'')+'>开奖前确认样本</button><button type="button" data-audit165="all" '+(d.mode==='all'?'disabled':'')+'>全部样本（含历史回填）</button></div><p style="font-size:12px;color:#666">同一来源、期号、栏目重复记录不重复计数，不同内容标记冲突。历史回填与开奖前确认分开，零样本不生成命中率。基准为49球无放回抽取六个正码；不等于预测保证。</p>';
 if(!groups.length)h+='<p>尚无已核对资料。保存后开奖自动更新复盘。</p>';else h+=groups.map(g=>statsCard(g,d.mode)).join('');
 return h+'</section>';
}
function persistDrafts(){for(const el of document.querySelectorAll('[data-audit165-doc]')){const doc=state().docs[Number(el.dataset.audit165Doc)];if(!doc)continue;for(const input of el.querySelectorAll('[data-audit165-field]'))doc['_'+input.dataset.audit165Field]=input.value;}}
document.addEventListener('input',e=>{if(e.target.id==='audit165-input'){const d=state();d.input=e.target.value;d.docs=[];const save=document.querySelector('button[data-audit165=save]');if(save)save.disabled=true;}else if(e.target.matches('[data-audit165-field]'))persistDrafts();});
document.addEventListener('change',async e=>{if(e.target.id!=='audit165-file')return;const f=e.target.files?.[0];if(!f)return;const k=scope();try{if(f.size>1024*1024)throw Error('JSON文件超过1MB');const text=await f.text();if(scope()!==k)return;const d=state();d.input=text;d.origin='paste';d.expected=null;preview(d);render();}catch(err){setMessage(err.message);}});
document.addEventListener('click',async e=>{const b=e.target.closest('button[data-audit165]');if(!b)return;const op=b.dataset.audit165,d=state();
 if(op==='file'){document.getElementById('audit165-file')?.click();return;}
 if(op==='clear'){d.input='';d.docs=[];d.expected=null;d.origin='paste';d.message='已清空待核对内容，历史档案不变。';render();return;}
 if(op==='preview'){d.input=document.getElementById('audit165-input')?.value||'';preview(d);render();return;}
 if(op==='pre'||op==='all'){d.mode=op;render();return;}
 if(op!=='save'||saving)return;
 if(typeof winCurOff==='function'&&winCurOff()>0){setMessage('请恢复最新期再保存图纸，避免历史窗口写入。');return;}
 persistDrafts();const lot=CUR_LOT,up=UP,k=scope();
 try{
  if(!d.docs.length)throw Error('请先重新分栏提取预览');
  const next=issue(),rows=actualRows(),records=d.docs.map(doc=>{
   const y=Number(doc._year||doc.year),p=Number(doc._period||doc.period),target=y*1000+p;
   if(d.expected&&p!==d.expected%1000)throw Error('原图期号与上传时选择不同，请纠正后重新上传');
   const rawKey=DrawCalendar160.recordKey(target);let date=null;try{if(target===next)date=pToDate(rawKey);}catch{}
   return A.make({...doc,year:doc.detectedYear,period:doc.detectedPeriod},lot,{source:doc._source??doc.source,year:y,period:p,rawText:d.input,origin:d.origin,next,drawDay:date,settled:rows.some(r=>DrawCalendar160.issue(r.p,r.d||r.date)===target)});
  });
  saving=true;const prior=currentRecords();up.imageMaterial165=RecordVault.mergeField('imageMaterial165',prior,records);
  try{await RecordVault.persist(lot,up);if(scope()!==k||UP!==up)throw Error('彩种或账号已切换，档案已保存至原空间');saveData();}catch(err){up.imageMaterial165=prior;throw err;}
  d.input='';d.docs=[];d.expected=null;d.origin='paste';d.message='已核对并保存 '+records.length+' 份资料；同内容重复入档不重复计数。';render();
 }catch(err){setMessage(err.message);}finally{saving=false;const el=document.querySelector('button[data-audit165=save]');if(el)el.disabled=false;}
});
root.ImageAuditUI165={panel,open};
})(window);

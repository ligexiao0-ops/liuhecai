(function(root){'use strict';
const vault=root.RecordVault||(typeof require==='function'?require('./record-vault'):null);
const fields=vault.fields;
function canonical(x){if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';return JSON.stringify(x);}
async function keyFor(field,r){const amended=r.groups?.length||r.slot||r.prospective137;
 const identity=r.recordId?(r.recordId+(amended?':provenance:'+canonical([r.groups||null,r.slot||null,r.sourceId||null,...(r.prospective137?[[r.generatedAt,r.validUntil,r.linkedBySize||null]]:[])]):'')):canonical(r);
 const text=field+':'+identity,digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');}
root.PrivateSync={owner:null,canonical,keyFor};if(typeof module!=='undefined')module.exports=root.PrivateSync;if(typeof document==='undefined')return;
let user=null,busy=false,changing=false,suppress=false,message='未登录云端账号；现有资料仍保存在本机。',timer,authChain=Promise.resolve();
const signatures=new WeakMap();
const originals=Object.fromEntries(Object.entries(LOTTERIES).map(([lot,c])=>[lot,c.up_key]));
const metaKey=lot=>'private-sync64:'+user.id+':'+lot;
function meta(lot){try{return JSON.parse(localStorage.getItem(metaKey(lot))||'{}');}catch(e){return {};}}
function putMeta(lot,m){localStorage.setItem(metaKey(lot),JSON.stringify(m));}
function say(s){message=s;paint();}
function assertCurrent(id,lot,up){if(!user||user.id!==id||CUR_LOT!==lot||UP!==up||changing)throw Error('账号或彩种已切换，本次同步停止。');}
function paint(){const el=document.getElementById('private-sync64');if(!el)return;el.querySelector('[data-sync-status]').textContent=message;el.querySelector('[data-sync-account]').textContent=user?'云端账号：'+user.email:'云端账号：未登录';el.querySelector('[data-sync-login]').hidden=!!user;el.querySelector('[data-sync-tools]').hidden=!user;el.querySelectorAll('button').forEach(b=>b.disabled=busy||changing);if(user)el.querySelector('[data-sync-auto]').checked=!!meta(CUR_LOT).auto;}
function show(){if(document.getElementById('private-sync64')){paint();return;}const host=document.querySelector('.content');if(!host)return;const el=document.createElement('details');el.id='private-sync64';el.className='card';el.innerHTML='<summary style="color:#1a6baa;font-weight:bold">☁ 账号与跨设备同步</summary><p data-sync-account></p><div data-sync-login><label>邮箱<input type="email" id="sync-email64" autocomplete="email" style="width:100%"></label><label>密码<input type="password" id="sync-password64" autocomplete="current-password" style="width:100%"></label><button type="button" data-sync-command="signin">登录</button> <button type="button" data-sync-command="signup">注册邮箱账号</button><p>手机、电脑使用同一个邮箱账号。首次注册可能需要在邮件中确认邮箱；原访问码继续用于进入系统。</p></div><div data-sync-tools hidden><button type="button" data-sync-command="pull">采用云端筛选并合并历史</button> <button type="button" data-sync-command="push">保留本机筛选并同步</button> <button type="button" data-sync-command="sync">立即同步</button> <button type="button" data-sync-command="legacy">合并登录前本机资料</button> <button type="button" data-sync-command="logout">退出云端账号</button><label style="display:block"><input type="checkbox" data-sync-auto>本彩自动同步（两分钟检查、修改后同步）</label><p>首次请选择采用哪一端筛选。两端同时修改时会暂停并让你选择；历史按原记录合并。退出后回到登录前本机资料。</p></div><p data-sync-status style="color:#1a6baa;overflow-wrap:anywhere"></p>';host.prepend(el);paint();}
async function activate(next){if((user&&user.id)===(next&&next.id))return;changing=true;paint();try{await RecordVault.persist(CUR_LOT,UP);user=next;root.PrivateSync.owner=next?next.id:null;for(const [lot,cfg]of Object.entries(LOTTERIES))cfg.up_key=originals[lot]+(next?':user:'+next.id:'');switchLottery(CUR_LOT);await RecordVault.ready(UP);signatures.set(UP,canonical(BackupTransfer.filters(UP)));message=next?'已切换至账号独立资料。首次同步请选择采用云端或本机筛选；旧资料可手动合并。':'已退出云端账号，恢复登录前本机资料。';}finally{changing=false;show();}}
async function sync(mode){if(!user||busy||changing)return;busy=true;paint();const id=user.id,lot=CUR_LOT,up=UP,m=meta(lot);let generation;try{await RecordVault.ready(up);assertCurrent(id,lot,up);generation=m.generation||0;
 const pr=await sb.from('user_prefs').select('prefs,version,updated_at').eq('user_id',id).eq('lot_type',lot).maybeSingle();if(pr.error)throw pr.error;assertCurrent(id,lot,up);const row=pr.data;
 if(!mode&&!m.initialized)throw Error('首次同步请先选择“采用云端筛选”或“保留本机筛选”。');
 if(!mode&&m.dirty&&row&&row.version!==m.version)throw Error('两端筛选都有修改，已保留本机内容；请选择采用云端或保留本机。');
 const knownKeys=new Set(),data={lot,prefs:row&&row.prefs||{},...Object.fromEntries(fields.map(field=>[field,[]]))};
 for(let start=0;;start+=500){const r=await sb.from('user_prediction_records').select('record_key,record').eq('user_id',id).eq('lot_type',lot).order('record_key').range(start,start+499);if(r.error)throw r.error;assertCurrent(id,lot,up);for(const x of r.data||[]){knownKeys.add(x.record_key);if(!fields.includes(x.record?.field))continue;data[x.record.field].push(x.record.value);}if((r.data||[]).length<500)break;if(start>=50000)throw Error('云端历史过多，请分批处理。');}
 const plan=BackupTransfer.prepare(data,lot,{allowEmpty:true,skipInvalidArchives:true});
 assertCurrent(id,lot,up);if((meta(lot).generation||0)!==generation)throw Error('同步期间本机筛选发生变化，已暂停；请重新同步。');
 const local=BackupTransfer.payload(lot,up);const adopts=mode==='pull'||(!mode&&!m.dirty);
 let prefs=adopts&&row?(mode==='pull'?plan.prefs:{...local.prefs,...plan.prefs}):local.prefs;
 const validated=BackupTransfer.prepare({...local,prefs},lot,{allowEmpty:true,skipInvalidArchives:true});
 let skippedArchives=plan.skippedArchives+validated.skippedArchives;
 const writes=[];
 for(const field of fields){for(const value of validated[field]){
  const recordKey=await keyFor(field,value);
  if(knownKeys.has(recordKey))continue;
  const record={field,value};
  if(new TextEncoder().encode(JSON.stringify(record)).length>15000){
   if(!vault.archiveFields.includes(field))throw Error('单条历史超过同步大小限制，请先导出备份。');
   skippedArchives++;
   continue;
  }
  writes.push({user_id:id,lot_type:lot,record_key:recordKey,record});
 }}
 for(let i=0;i<writes.length;i+=100){assertCurrent(id,lot,up);const r=await sb.from('user_prediction_records').upsert(writes.slice(i,i+100),{onConflict:'user_id,lot_type,record_key',ignoreDuplicates:true});if(r.error)throw r.error;}
 let version=row?row.version:0;const changed=!row||canonical(prefs)!==canonical(row.prefs);
 if(changed){assertCurrent(id,lot,up);if((meta(lot).generation||0)!==generation)throw Error('本机刚有修改，已保留，稍后重试。');const value={user_id:id,lot_type:lot,prefs,version:version+1,updated_at:new Date().toISOString()};const r=row?await sb.from('user_prefs').update(value).eq('user_id',id).eq('lot_type',lot).eq('version',version).select('version'):await sb.from('user_prefs').insert(value).select('version');if(r.error)throw r.error;if(!r.data||r.data.length!==1)throw Error('另一设备刚更新了筛选，请重新选择采用哪端。');version++;}
 assertCurrent(id,lot,up);if((meta(lot).generation||0)!==generation)throw Error('同步期间发生新修改，本机已保留，稍后重试。');RecordVault.mergeHistory(up,plan);if(adopts&&row){for(const k of Object.keys(local.prefs))delete up[k];Object.assign(up,prefs);}await RecordVault.persist(lot,up);assertCurrent(id,lot,up);putMeta(lot,{...meta(lot),initialized:true,version,dirty:false,lastSuccess:new Date().toISOString()});signatures.set(up,canonical(BackupTransfer.filters(up)));suppress=true;try{saveData();}finally{suppress=false;}const y=scrollY;render();requestAnimationFrame(()=>scrollTo(0,y));say('本彩筛选和历史已同步 · '+new Date().toLocaleTimeString()+'。原推荐期号、版本与保存时间保留。'+(skippedArchives?' '+skippedArchives+' 条旧资料因格式或大小未同步，原件可从已有设备导出。':''));
 }catch(e){say('同步未完成：'+(e.message||'网络错误')+'。本机记录保留；可重试或导出备份。');}finally{busy=false;paint();}}
async function legacy(){if(!user)return;if(!confirm('将登录前本机的本彩筛选和历史合并到当前账号？当前账号筛选将采用旧筛选；可先导出备份。'))return;const id=user.id,lot=CUR_LOT,up=UP,old=JSON.parse(localStorage.getItem(originals[lot])||'{}'),history=await RecordVault.read(lot);assertCurrent(id,lot,up);RecordVault.applyPreferences(lot,old,originals[lot]);RecordVault.mergeHistory(old,history);RecordVault.recoverDrafts(lot,old,true);const plan=BackupTransfer.prepare(BackupTransfer.payload(lot,old),lot);RecordVault.mergeHistory(up,plan);Object.assign(up,plan.prefs);saveData();render();say('已合并登录前资料到当前账号本机空间，请点击同步。');}
const save=window.saveData;window.saveData=function(){const sig=canonical(BackupTransfer.filters(UP)),changed=signatures.get(UP)!==sig;signatures.set(UP,sig);const r=save.apply(this,arguments);if(user&&!suppress&&!changing){const lot=CUR_LOT,m=meta(lot);if(changed){putMeta(lot,{...m,dirty:true,generation:(m.generation||0)+1});clearTimeout(timer);if(m.auto)timer=setTimeout(()=>{if(CUR_LOT===lot)sync();},1500);}}return r;};
const renderBase=window.render;window.render=function(){const r=renderBase.apply(this,arguments);show();return r;};
document.addEventListener('change',e=>{if(!e.target.matches('[data-sync-auto]')||!user)return;const m=meta(CUR_LOT);putMeta(CUR_LOT,{...m,auto:e.target.checked});say(e.target.checked?'本彩自动同步已开启；首次仍须选择采用哪端筛选。':'本彩自动同步已关闭。');});
document.addEventListener('click',async e=>{const button=e.target.closest('[data-sync-command]');if(!button||busy||changing)return;const command=button.dataset.syncCommand;try{if(['signin','signup'].includes(command)){busy=true;paint();const email=document.getElementById('sync-email64').value.trim(),password=document.getElementById('sync-password64').value;if(!email||password.length<8)throw Error('请输入邮箱和至少8位密码。');const r=command==='signin'?await sb.auth.signInWithPassword({email,password}):await sb.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}});if(r.error)throw r.error;document.getElementById('sync-password64').value='';say(r.data.session?'账号登录成功，正在载入独立空间。':'注册申请已提交，请查看邮箱确认，再回来登录。');}else if(command==='logout'){await RecordVault.persist(CUR_LOT,UP);const r=await sb.auth.signOut({scope:'local'});if(r.error)throw r.error;}else if(command==='legacy'){await legacy();}else await sync(command==='sync'?null:command);}catch(err){say(err.message||'操作失败，请重试。');}finally{busy=false;paint();}});
root.PrivateSync.sync=sync;root.PrivateSync.activate=activate;root.PrivateSync.state=()=>({owner:user&&user.id,busy,changing,message});
show();if(sb&&sb.auth){sb.auth.onAuthStateChange((event,session)=>{authChain=authChain.then(()=>activate(session&&session.user||null)).catch(e=>say('账号空间加载失败：'+e.message));});sb.auth.getSession().then(r=>{if(r.error)throw r.error;authChain=authChain.then(()=>activate(r.data.session&&r.data.session.user||null)).catch(e=>say('账号空间加载失败：'+e.message));}).catch(e=>say('登录状态读取失败：'+e.message));}
setInterval(()=>{if(user&&!busy&&!changing&&document.visibilityState==='visible'&&meta(CUR_LOT).auto)sync();},120000);window.addEventListener('online',()=>{if(user&&meta(CUR_LOT).auto)sync();});
})(typeof window==='undefined'?globalThis:window);

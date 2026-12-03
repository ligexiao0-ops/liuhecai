(function(){'use strict';let results=[],url='',period='',text='',status='',busy=false,lastLot='';const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const original=window.renderImg;window.renderImg=function(){
 if(lastLot!==CUR_LOT){lastLot=CUR_LOT;url=SourceSlots.forLot(CUR_LOT)[0]?.url||'';results=[];text='';status='';}
 return '<section class="card"><h3>🌐 网址采集与文字识别</h3><p>当前彩种：'+esc(({xa:'新奥',la:'老奥',gc:'港彩'})[CUR_LOT])+'。请先确认资料属于该彩种；不自动把一个网址应用到三彩。只显示当前预测期，不展示旧期资料。</p><p>'+SourceSlots.forLot(CUR_LOT).map(s=>'<button data-web-source="'+s.id+'">'+s.id+'：'+s.name+'</button>').join(' ')+'</p><small>这些按钮会直接读取所选来源的公开正文。验收后按本彩本期展示。</small><input id="web-url" style="width:100%;box-sizing:border-box" value="'+esc(url)+'"><p>预测期 <input id="web-period" readonly type="number" value="'+esc(NEXT)+'" style="width:90px"> <button data-web="load">读取网址文字</button></p><p id="web-status">'+esc(status)+'</p><textarea id="web-text" rows="6" style="width:100%;box-sizing:border-box" placeholder="也可以粘贴网页文字，例如：282期：杀尾【1】">'+esc(text)+'</textarea><button data-web="parse">按期提取并预览</button><div id="web-results"></div><details><summary>正文网址每期要换吗？</summary><p>通常同一栏目地址可以重复使用，网站更新其中的期号和内容。三中三、特码、杀肖等可能在同页，也可能分别加载不同正文；入口地址、域名或栏目路径变动时才需重新取得。一个网址包含三彩时，必须按切换后正文中的彩种标记区分。</p><ol><li>电脑打开能看到当期号码的网页，按F12，打开“网络／Network”。</li><li>刷新网页，先选择“文档／Doc”；正文动态加载时再查看“Fetch/XHR”。</li><li>点请求，在“响应／Response”或“预览／Preview”中找到当前预测期及号码，例如“284期”“36码”。广告、统计脚本和开奖小组件不算资料正文。</li><li>确认有正文后，右键请求→复制→复制链接地址（Copy URL）；或在“标头／Headers”复制完整Request URL。</li><li>把完整链接粘贴到网址框。若仍需要浏览器会话校验，链接本身不能保证自动读取；可复制当期正文到文字框提取。</li></ol><a href="https://developer.chrome.com/docs/devtools/network/reference" target="_blank" rel="noopener">Chrome官方网络面板说明</a></details></section>'+original();};
function htmlText(html){const doc=new DOMParser().parseFromString(html,'text/html');doc.querySelectorAll('script,style,noscript').forEach(n=>n.remove());doc.querySelectorAll('br,li,tr,p,div,h1,h2,h3').forEach(n=>n.append('\n'));return doc.body.textContent;}
function preview(){const box=document.getElementById('web-results');if(!box)return;let c=null;try{if(typeof getPracticeContext==='function')c=getPracticeContext(true);}catch(_){}box.innerHTML=results.map((r,i)=>{const pool=WebTextRules.pool(r,c?.attrs||(n=>({生肖:gz(n),单双:gpar(n),大小:gsz(n),家野:gfam(n),波色:gwv(n),五行:gwx(n),合数单双:ghe(n)})));return '<article class="web-claim"><b style="color:'+(r.action==='exclude'?'#ae2828':'#167744')+'">'+({te:'特码',z3:'正码',lx:'连肖',pt:'平特一肖',p7:'平特范围'}[r.game]||r.game)+' · 第'+r.period+'期 · '+esc(r.label)+' · '+(r.action==='exclude'?'排除备选':'候选备选')+'</b><p>'+esc(r.kind)+'</p><p>'+(typeof CandidateDisplay!=='undefined'?CandidateDisplay.summary(pool):esc(pool.join('、')))+'</p><button title="复制本条（含彩种／期号）" aria-label="复制本条" data-web-copy="'+i+'">📋</button> '+(r.period===Number(NEXT)&&pool.length&&r.game!=='p7'?PracticalActions.buttons(pool,r.game,'网址 第'+r.period+'期 '+r.label,r.action):'<small>历史期或平特号码范围，仅核对与复制，不应用为当前期。</small>')+'</article>';}).join('')||'<p>未找到该期的明确属性和值；栏目标题、广告和开奖结果不会作为候选。</p>';}
function message(value){status=value;const el=document.getElementById('web-status');if(el)el.textContent=value;}
function update(){const el=document.getElementById('web-text');if(el)el.value=text;preview();}
function key(value){try{const u=new URL(value);return u.origin+u.pathname.replace(/\/$/,'');}catch(_){return '';}}
function previewData(ns,target){
 const rows=ns.entries.filter(e=>e.status!=='pending'&&!e.struck),pending=ns.entries.filter(e=>e.status==='pending').length;
 const mapped=rows.flatMap(e=>{const c=window.PredictionSources?.candidates(e);return c?[{period:+e.period,label:e.title,kind:c.kind,values:c.values,game:c.game,action:c.action}]:[];});
 return {text:rows.map(e=>e.rawText).join('\n'),results:mapped,status:ns.name+' · 第'+target+'期 · 可用 '+mapped.length+'项'+(pending?'，待更新 '+pending+'项':'')+
  ' · '+ns.capturedAt+(ns.status==='stale'?'（暂用本期上次实采）':ns.transport==='server'?'（服务器实采）':'（已存快照）')};
}
async function cached(u,lot,target){
 const nr=await fetch('prediction-source-cache.json?ts='+Date.now(),{cache:'no-store'});if(nr.ok){const nc=await nr.json(),matches=(nc.sources||[]).concat(nc.previous||[]).filter(s=>key(s.url)===key(u));
 const ns=matches.find(s=>s.lot===lot&&+s.period===+target&&s.status!=='failed'&&s.entries?.length);
 if(ns)return previewData(ns,target);
 if(matches.length)return null;
 }const r=await fetch('three-source-cache.json?ts='+Date.now());if(!r.ok)throw Error('来源缓存读取失败 HTTP '+r.status);
 const cache=await r.json(),source=(cache.sources||[]).find(s=>key(s.url)===key(u)||key(s.resolvedUrl)===key(u)||(s.aliases||[]).some(a=>key(a)===key(u)));
 if(!source)return null;
 const entries=(source.entries||[]).filter(x=>x.lot===lot),matched=entries.filter(x=>+x.period===+target);
 if(!entries.length&&(source.entries||[]).length)throw Error('该来源目前仅有'+[...new Set(source.entries.map(x=>({xa:'新奥',la:'老奥',gc:'港彩'})[x.lot]||x.lot))].join('、')+'资料；当前彩种不匹配，请切换后读取');
 if(!matched.length){const blocks=String(source.text||'').split(/(?=\d{1,3}期)/).filter(b=>new RegExp('^'+target+'期').test(b));if(blocks.some(b=>/(?:00[\s.,，、]*){6,}/.test(b)))return {text:target+'期：待网站更新（全00占位）',results:[],status:'第'+target+'期全00是待更新占位，网址尚未发布号码；不计失败、不用旧期替代。'};throw Error(entries.length?'来源'+source.source+'未取得当前预测第'+target+'期资料；不显示旧期':'来源'+source.source+'采集端未取得正文（'+(source.status||'未知原因')+'）。浏览器可打开不代表采集端获得同样内容');}
 return {text:matched.map(x=>x.period+'期：'+x.label+'【'+x.pool.join('、')+'】').join('\n'),results:matched.map(x=>({period:+x.period,label:x.label,kind:['lx','pt'].includes(x.game)?'生肖':'号码',values:x.pool,game:x.game,action:x.action||'track'})),status:'已提取来源'+source.source+' 第'+target+'期 '+matched.length+'组；云端快照 '+(source.capturedAt||cache.capturedAt)+'，请核对期数。'+(source.lastAttemptStatus?' 最近重新采集未成功，保留旧快照。':'')};
}
function availability(){}
document.addEventListener('click',async e=>{
 const quick=e.target.closest('[data-web-source],[data-web-entry]');if(quick){const parts=(quick.dataset.webEntry||quick.dataset.webSource).split('|'),urls=Object.fromEntries(SourceSlots.forLot(CUR_LOT).map(s=>[s.id,s.url]));const input=document.getElementById('web-url');if(input&&urls[parts[0]]){input.value=urls[parts[0]];document.getElementById('web-period').value=NEXT;document.querySelector('[data-web="load"]').click();}return;}

 const cp=e.target.closest('[data-web-copy]');if(cp){const r=results[+cp.dataset.webCopy];if(r)navigator.clipboard.writeText(({xa:'新奥',la:'老奥',gc:'港彩'})[CUR_LOT]+'，'+r.period+'期，'+r.label+'，'+r.values.join('，')).then(()=>showClickFeedback('✅ 已复制')).catch(()=>showClickFeedback('复制失败，请手动复制'));return;}
 const b=e.target.closest('[data-web]');if(!b)return;e.preventDefault();if(busy){message('正在读取，请稍候…');return;}
 url=document.getElementById('web-url').value.trim();period=document.getElementById('web-period').value;text=document.getElementById('web-text').value;
 const lot=CUR_LOT,target=Number(period);results=[];
 try{
 if(target!==Number(NEXT))throw Error('只读取当前预测第'+NEXT+'期，请先核对已录入开奖期数');
 if(b.dataset.web==='parse'){results=WebTextRules.parse(text,target);update();message('已提取 '+results.length+'条；应用前请核对彩种、期数和用途。');return;}
 busy=true;message('正在读取网址与来源缓存…');update();
 const u=new URL(url);if(!['https:','http:'].includes(u.protocol))throw Error('请使用http或https网址');
 const available=SourceSlots.sources.filter(s=>key(s.url)===key(u.href));
 const slot=available.find(s=>s.lot===lot);
 if(available.length&&!slot)throw Error('该资料入口与当前彩种不符');
 let data=null,diagnostic='';
 if(slot&&window.MaterialSource152)try{
  const live=await window.MaterialSource152.read(slot,target);
  if(live.status!=='failed'&&live.entries.length)data=previewData(live,target);
  else diagnostic=live.errors?.at(-1)?.error||'源站尚无本期正文';
 }catch(err){diagnostic=err.message;}
 if(!data)try{data=await cached(u.href,lot,target);}catch(err){diagnostic=diagnostic||err.message;}
 if(slot&&!data)throw Error(diagnostic||'当前没有该来源第'+target+'期的正文');
 if(!data){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{const r=await fetch(u.href,{signal:controller.signal,credentials:'omit'});if(!r.ok)throw Error('HTTP '+r.status);const content=await r.text();if(/<title>\s*Security\s*<\/title>/i.test(content))throw Error('采集请求收到安全校验页');const loaded=htmlText(content),parsed=WebTextRules.parse(loaded,target);if(!parsed.length)throw Error('没有读到该期明确资料，正文可能位于内嵌页面');data={text:loaded,results:parsed,status:'已直接读取并提取 '+parsed.length+'条'};}
 catch(err){const r=await fetch('website-text-cache.json?ts='+Date.now());if(!r.ok)throw err;const cache=await r.json(),page=(cache.pages||[]).find(p=>key(p.url)===key(u.href))||(key(cache.source)&&new URL(cache.source).host===u.host?{text:(cache.pages||[]).map(p=>p.text).join('\n')}:null);if(!page)throw Error('网页禁止跨站读取或需要安全校验，且暂无匹配缓存。可以粘贴网页文字提取');data={text:page.text,results:WebTextRules.parse(page.text,target),status:'云端文字快照 '+cache.capturedAt+'；不是实时读取'};}
 finally{clearTimeout(timer);}
 }
 if(CUR_LOT!==lot||Number(NEXT)!==target){message('读取期间彩种或预测期改变，请在所需彩种和期号重新读取。');return;}
 results=data.results;text=data.text||results.map(r=>r.period+'期：'+r.label+'【'+r.values.join('、')+'】').join('\n');update();message(data.status+(results.length||/待更新/.test(data.status)?'':'；该期未发现可提取资料'));window.PredictionSources?.redraw();
 }catch(err){message('读取／提取失败：'+err.message+'。可粘贴网页文字后提取。');try{update();}catch(_){}if(typeof showClickFeedback==='function')showClickFeedback('读取未成功，请查看网址下方原因');}
 finally{busy=false;}
});
document.addEventListener('DOMContentLoaded',()=>{const base=window.render;window.render=function(){const r=base.apply(this,arguments);if(activeTab==='img'){preview();availability();}return r;};if(activeTab==='img')availability();});
})();

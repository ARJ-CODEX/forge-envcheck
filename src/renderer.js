
'use strict';
const $=(s,r)=>(r||document).querySelector(s);
const $$=(s,r)=>Array.from((r||document).querySelectorAll(s));
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
let toastTimer=null;
function toast(msg){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.appendChild(t);}t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},3800);}
function confirmDialog(title,message,label){return new Promise(resolve=>{const back=document.createElement('div');back.className='modal-back';back.innerHTML='<div class="modal" role="dialog" aria-modal="true"><h3></h3><p></p><div class="row"><button class="btn btn-ghost" data-a="cancel">Cancel</button><button class="btn" data-a="ok"></button></div></div>';back.querySelector('h3').textContent=title;back.querySelector('p').textContent=message;back.querySelector('[data-a="ok"]').textContent=label||'Confirm';const done=v=>{back.remove();document.removeEventListener('keydown',onKey);resolve(v);};const onKey=e=>{if(e.key==='Escape')done(false);};document.addEventListener('keydown',onKey);back.addEventListener('click',e=>{if(e.target===back)done(false);const a=e.target.getAttribute&&e.target.getAttribute('data-a');if(a==='ok')done(true);if(a==='cancel')done(false);});document.body.appendChild(back);back.querySelector('[data-a="cancel"]').focus();});}
function promptDialog(title,label,initial){return new Promise(resolve=>{const back=document.createElement('div');back.className='modal-back';back.innerHTML='<div class="modal" role="dialog" aria-modal="true"><h3></h3><label><span></span><input></label><div class="row"><button class="btn btn-ghost" data-a="cancel">Cancel</button><button class="btn" data-a="ok">OK</button></div></div>';back.querySelector('h3').textContent=title;back.querySelector('label span').textContent=label;const input=back.querySelector('input');input.value=initial||'';const done=v=>{back.remove();document.removeEventListener('keydown',onKey);resolve(v);};const onKey=e=>{if(e.key==='Escape')done(null);if(e.key==='Enter')done(input.value);};document.addEventListener('keydown',onKey);back.addEventListener('click',e=>{if(e.target===back)done(null);const a=e.target.getAttribute&&e.target.getAttribute('data-a');if(a==='ok')done(input.value);if(a==='cancel')done(null);});document.body.appendChild(back);input.focus();input.select();});}
function showView(name){$$('.view').forEach(v=>v.classList.toggle('is-active',v.id==='view-'+name));$$('.nav-item').forEach(n=>n.classList.toggle('is-active',n.dataset.view===name));closeDrawer();}
function openDrawer(){$('#drawer').classList.add('is-open');$('#backdrop').hidden=false;$('#menuBtn').setAttribute('aria-expanded','true');}
function closeDrawer(){$('#drawer').classList.remove('is-open');$('#backdrop').hidden=true;$('#menuBtn').setAttribute('aria-expanded','false');}
document.addEventListener('DOMContentLoaded',()=>{
 $('#menuBtn').addEventListener('click',openDrawer);
 $('#drawerClose').addEventListener('click',closeDrawer);
 $('#backdrop').addEventListener('click',closeDrawer);
 $$('.nav-item').forEach(n=>n.addEventListener('click',()=>showView(n.dataset.view)));
 $$('.arj-links a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();if(window.appApi)window.appApi.openExternal(a.href);}));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer();});
 if(typeof initApp==='function')initApp();
});
async function saveText(name,text){try{const r=await window.appApi.saveText({name,text});if(r&&r.ok)toast('Saved to '+r.path);else if(r&&!r.canceled)toast(r.error||'Save failed.');return r;}catch(err){toast('Save failed: '+err.message);return{ok:false,error:err.message};}}
async function copyText(text,label){try{const r=await window.appApi.copy(text);toast(r&&r.ok?(label||'Copied.'):((r&&r.error)||'Copy failed.'));}catch(err){toast('Copy failed: '+err.message);}}


const C=window.EnvCheckCore;let result=null;
function render(){if(!result)return;const s=C.summarize(result.tools);
 $('#statFound').textContent=s.found+' / '+s.total;$('#statMissing').textContent=s.missing;
 $('#statMem').textContent=C.fmtBytes(result.memFree);$('#statDisk').textContent=C.fmtBytes(result.diskFree);
 $('#sysList').innerHTML=result.system.map(r=>'<div class="card"><div class="row"><strong class="grow">'+esc(r.label)+'</strong><span>'+esc(r.value)+'</span></div></div>').join('');
 const q=$('#filter').value.trim().toLowerCase();
 const tools=result.tools.filter(t=>!q||(t.label+' '+t.group+' '+t.cmd).toLowerCase().includes(q));
 $('#toolList').innerHTML=tools.length?tools.map(t=>'<div class="card"><div class="row">'+
  '<span class="badge '+(t.found?'okb':'err')+'">'+(t.found?'found':'missing')+'</span>'+
  '<strong class="grow">'+esc(t.label)+' <span class="muted small">'+esc(t.group)+'</span></strong>'+
  (t.found?'<span>'+esc(t.version||t.detail||'')+'</span><span class="muted mono small">'+esc(t.path)+'</span>':'<span class="muted">'+esc(t.cmd)+' not on PATH</span>')+
  '</div></div>').join(''):'<p class="muted">No tools match the filter.</p>';
 $('#pathList').innerHTML=result.path.map(p=>'<div class="card"><div class="row"><span class="mono grow">'+esc(p.dir||'(empty)')+'</span>'+
  (p.duplicate?'<span class="badge err">duplicate</span>':'')+(p.exists===false?'<span class="badge err">missing folder</span>':'')+
  (p.empty?'<span class="badge err">empty = current folder</span>':p.relative?'<span class="badge err">relative</span>':'')+'</div></div>').join('')+
  result.session.map(r=>'<div class="card"><div class="row"><strong class="grow">'+esc(r.label)+'</strong><span>'+esc(r.value)+'</span></div></div>').join('');
 $('#status').textContent='Checked '+new Date(result.checkedAt).toLocaleTimeString()+' — '+s.found+' of '+s.total+' tools found.';}
function initApp(){
 $('#filter').addEventListener('input',render);
 $('#runBtn').addEventListener('click',async()=>{const btn=$('#runBtn');btn.disabled=true;$('#status').textContent='Checking tools (read-only)…';
  try{const r=await window.appApi.runEnvCheck();
   if(!r.ok){toast(r.error||'Check failed.');$('#status').textContent='Check failed.';return;}
   result=r.result;$('#copyBtn').disabled=false;$('#saveBtn').disabled=false;render();}
  catch(err){toast('Check failed: '+err.message);}
  finally{btn.disabled=false;}});
 $('#copyBtn').addEventListener('click',()=>{if(result)copyText(C.buildReport(result),'Report copied.');});
 $('#saveBtn').addEventListener('click',()=>{if(result)saveText('forge-envcheck-report.txt',C.buildReport(result));});}

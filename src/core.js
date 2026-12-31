'use strict';
(function(root){
function esc(s){return String(s==null?'':s).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));}
const TOOLS=[
 {cmd:'git',args:['--version'],label:'Git',group:'Version control'},
 {cmd:'node',args:['--version'],label:'Node.js',group:'Runtimes'},
 {cmd:'npm',args:['--version'],label:'npm',group:'Runtimes'},
 {cmd:'python3',args:['--version'],label:'Python 3',group:'Runtimes'},
 {cmd:'pip3',args:['--version'],label:'pip',group:'Runtimes'},
 {cmd:'java',args:['-version'],label:'Java',group:'Runtimes'},
 {cmd:'go',args:['version'],label:'Go',group:'Runtimes'},
 {cmd:'rustc',args:['--version'],label:'Rust',group:'Runtimes'},
 {cmd:'cargo',args:['--version'],label:'Cargo',group:'Runtimes'},
 {cmd:'gcc',args:['--version'],label:'GCC',group:'Compilers & build'},
 {cmd:'g++',args:['--version'],label:'G++',group:'Compilers & build'},
 {cmd:'clang',args:['--version'],label:'Clang',group:'Compilers & build'},
 {cmd:'make',args:['--version'],label:'Make',group:'Compilers & build'},
 {cmd:'cmake',args:['--version'],label:'CMake',group:'Compilers & build'},
 {cmd:'docker',args:['--version'],label:'Docker',group:'Containers & tools'},
 {cmd:'kubectl',args:['version','--client'],label:'kubectl',group:'Containers & tools'},
 {cmd:'code',args:['--version'],label:'VS Code',group:'Containers & tools'},
 {cmd:'sqlite3',args:['--version'],label:'SQLite',group:'Containers & tools'}];
function parseVersion(text){const m=String(text||'').match(/\d+\.\d+(?:\.\d+)?(?:[-+][0-9A-Za-z.-]+)?/);return m?m[0]:'';}
function firstLine(text){return String(text||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean)[0]||'';}
function fmtBytes(n){if(n==null||n===''||typeof n==='boolean')return '–';const v=Number(n);if(!Number.isFinite(v)||v<0)return '–';const u=['B','KB','MB','GB','TB'];let i=0,x=v;
 while(x>=1024&&i<u.length-1){x/=1024;i++;}return (i===0?String(Math.round(x)):x.toFixed(1))+' '+u[i];}
function analyzePath(entries,exists){const seen=new Map();return (entries||[]).map((dir,i)=>{
 const norm=String(dir).length>1?String(dir).replace(/\/+$/,''):String(dir);
 const dup=seen.has(norm);if(!dup)seen.set(norm,i);
 return{dir,duplicate:dup,exists:dir===''||!exists?null:!!exists(dir),relative:!String(dir).startsWith('/'),empty:dir===''}});}
function summarize(tools){const list=tools||[];const found=list.filter(t=>t.found).length;
 return{found,missing:list.length-found,total:list.length};}
function buildReport(result){const r=result||{};const s=summarize(r.tools);const lines=[];
 lines.push('FORGE EnvCheck report');lines.push('Checked: '+(r.checkedAt||''));
 lines.push('Tools: '+s.found+' found, '+s.missing+' missing of '+s.total);lines.push('');
 lines.push('System:');(r.system||[]).forEach(row=>lines.push('  '+row.label+': '+((row.label==='Hostname'||row.label==='User')?'(hidden in report)':row.value)));lines.push('');
 lines.push('Tools:');(r.tools||[]).forEach(t=>lines.push('  ['+t.group+'] '+t.label+': '+(t.found?(t.version||t.detail||'found')+' ('+t.path+')':'not found')));
 lines.push('');lines.push('PATH:');(r.path||[]).forEach(p=>lines.push('  '+p.dir+(p.duplicate?' (duplicate)':'')+(p.exists===false?' (missing folder)':'')+(p.empty?' (empty entry = current folder)':p.relative?' (relative entry)':'')));
 lines.push('');lines.push('Session:');(r.session||[]).forEach(row=>lines.push('  '+row.label+': '+row.value));
 return lines.join('\n')+'\n';}
const api={esc,TOOLS,parseVersion,firstLine,fmtBytes,analyzePath,summarize,buildReport};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.EnvCheckCore=api;
})(typeof window!=='undefined'?window:globalThis);

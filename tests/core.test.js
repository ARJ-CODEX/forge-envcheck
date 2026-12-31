'use strict';const test=require('node:test');const assert=require('node:assert');const C=require('../src/core.js');
test('tool list fixed, unique commands, version args only',()=>{const cmds=C.TOOLS.map(t=>t.cmd);
 assert.strictEqual(new Set(cmds).size,cmds.length);assert.ok(cmds.includes('git'));assert.ok(cmds.includes('node'));
 C.TOOLS.forEach(t=>{assert.ok(!/[;&|<>$`]/.test(t.cmd));t.args.forEach(a=>assert.ok(!/[;&|]/.test(a)));});});
test('parseVersion extracts semver-ish',()=>{assert.strictEqual(C.parseVersion('git version 2.43.0'),'2.43.0');
 assert.strictEqual(C.parseVersion('v20.11.1'),'20.11.1');assert.strictEqual(C.parseVersion('no version here'),'');
 assert.strictEqual(C.parseVersion('openjdk 17.0.9 2023'),'17.0.9');});
test('fmtBytes',()=>{assert.strictEqual(C.fmtBytes(512),'512 B');assert.strictEqual(C.fmtBytes(1536),'1.5 KB');
 assert.strictEqual(C.fmtBytes(1024*1024*1024),'1.0 GB');assert.strictEqual(C.fmtBytes(-1),'–');});
test('analyzePath duplicates, missing, relative',()=>{const r=C.analyzePath(['/usr/bin','/opt/x','/usr/bin','rel/bin'],d=>d!=='/opt/x');
 assert.strictEqual(r[2].duplicate,true);assert.strictEqual(r[1].exists,false);assert.strictEqual(r[3].relative,true);
 assert.strictEqual(r[0].duplicate,false);});
test('summarize and report contain no hidden values',()=>{const result={checkedAt:'2026-01-01',system:[{label:'OS',value:'Linux'}],
 tools:[{label:'Git',group:'Version control',found:true,version:'2.43.0',path:'/usr/bin/git'},{label:'Go',group:'Runtimes',found:false}],
 path:[{dir:'/usr/bin',duplicate:false,exists:true,relative:false}],session:[{label:'SSH_AUTH_SOCK',value:'present (value hidden)'}]};
 assert.deepStrictEqual(C.summarize(result.tools),{found:1,missing:1,total:2});
 const rep=C.buildReport(result);assert.match(rep,/Git: 2\.43\.0/);assert.match(rep,/Go: not found/);assert.ok(!rep.includes('/run/user'));});

test('regression: fmtBytes unknown, PATH empty/trailing dup, report redaction',()=>{
 assert.strictEqual(C.fmtBytes(null),'–');assert.strictEqual(C.fmtBytes(''),'–');
 const p=C.analyzePath(['/usr/bin','/usr/bin/',''],()=>true);
 assert.strictEqual(p[1].duplicate,true);assert.strictEqual(p[2].empty,true);assert.strictEqual(p[2].exists,null);
 const r=C.buildReport({tools:[],system:[{label:'Hostname',value:'secret-host'},{label:'User',value:'secret-user'}],path:[{dir:'',empty:true,relative:true}],session:[]});
 assert.ok(!r.includes('secret-host')&&!r.includes('secret-user'));assert.ok(r.includes('empty entry'));});

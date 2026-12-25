process.env.ALL30='1';const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium}=require('./lib.js'),fs=require('fs'),path=require('path');(async()=>{const r={runs:0,kept:0,wrong:0,errs:[]};const end=Date.now()+20000;
while(Date.now()<end&&r.runs<8){const d=fs.mkdtempSync(path.join(OUT,'upg-')),f=d+'/case-index.html';fs.copyFileSync(PREV,f);
let x=await chromium.launchPersistentContext(d+'/prof');let p=await x.newPage();p.on('pageerror',e=>r.errs.push(e.message));await p.goto('file://'+f);await p.click('text=Load sample cases');await p.waitForTimeout(300);const before=await p.evaluate(()=>JSON.stringify(state.cases));
const restart=r.runs%2;if(restart){await x.close();}else await p.close();
fs.copyFileSync(APPFILE,f);if(restart)x=await chromium.launchPersistentContext(d+'/prof');p=await x.newPage();p.on('pageerror',e=>r.errs.push(e.message));
await p.goto('file://'+f).catch(()=>{});await p.waitForSelector('html[data-ready]',{state:'attached'});await p.waitForTimeout(150);const after=await p.evaluate(()=>JSON.stringify(state.cases));
await p.evaluate(()=>commit(s=>{s.cases.push({id:newId(),caseNumber:'Z',diagnosis:'Z',added:'2026-01-01'})}));await p.waitForTimeout(100);await p.reload();await p.waitForSelector('html[data-ready]',{state:'attached'});
const end2=await p.evaluate(()=>JSON.stringify(state.cases.filter(c=>c.caseNumber!=='Z'))),z=await p.evaluate(()=>state.cases.filter(c=>c.caseNumber==='Z').length);const n=JSON.parse(before).length;r.cases=n;r.runs++;n===30&&after===before&&end2===before&&z===1?r.kept++:r.wrong++;await x.close();fs.rmSync(d,{recursive:true})}
if(r.kept!==r.runs||r.runs<4||r.errs.length)throw Error(JSON.stringify(r));console.log('PASS',JSON.stringify(r))})().catch(e=>{console.error(e);process.exit(1)})

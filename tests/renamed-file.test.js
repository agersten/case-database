const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
// rename rehearsal: old file name, browser closed, new file name (with the old one gone, and with it left in place)
process.env.ALL30='1';const {chromium}=require('./lib.js'),assert=require('assert'),fs=require('fs'),os=require('os'),path=require('path');(async()=>{let kept=0;for(let i=0;i<6;i++){const d=fs.mkdtempSync(path.join(OUT,'ren-'));const o=d+'/case-index.html',n=d+'/case-database.html';fs.copyFileSync(PREV,o);
let x=await chromium.launchPersistentContext(d+'/prof',{});let p=await x.newPage();await p.goto('file://'+o);await p.click('text=Load sample cases');await p.waitForTimeout(400);const want=await p.evaluate(()=>JSON.stringify(state.cases));await x.close();
fs.copyFileSync(APPFILE,n);if(i%2)fs.unlinkSync(o);x=await chromium.launchPersistentContext(d+'/prof',{});p=await x.newPage();await p.goto('file://'+n);await p.waitForTimeout(200);const got=await p.evaluate(()=>JSON.stringify(state.cases));if(got===want&&JSON.parse(got).length===30)kept++;await x.close();fs.rmSync(d,{recursive:true})}
if(kept!==6)throw Error('kept '+kept+' of 6');console.log('PASS')})().catch(e=>{console.error(e);process.exit(1)})

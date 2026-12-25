// The import button in the header: between Save and Backup and sharing, same size as Save, opens the file chooser, adds to the cases already there.
const {APP,OUT,chromium}=require('./lib.js'),assert=require('assert'),fs=require('fs'),shots=!!process.env.SHOTS;
(async()=>{const b=await chromium.launch(),x=await b.newContext({viewport:{width:1280,height:700},deviceScaleFactor:shots?2:1,acceptDownloads:true}),p=await x.newPage();p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(APP);
const line=()=>p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),h=r('h1'),s=r('#saveBtn'),d=r('#dataBtn');return d.top<h.bottom&&s.top===d.top});
assert.deepEqual(await p.locator('#ownerBtns button').evaluateAll(l=>l.map(e=>e.id)),['saveBtn','importBtn','dataBtn']);
assert.equal(await p.getAttribute('#importBtn','title'),'Import cases');
const size=s=>p.locator(s).evaluate(e=>[e.offsetWidth,e.offsetHeight]);assert.deepEqual(await size('#importBtn'),await size('#saveBtn'));
assert(await line(),'header stays on one line at 1280');
const file=(name,text)=>({name,mimeType:'text/plain',buffer:Buffer.from(text)}),count=()=>p.evaluate(()=>state.cases.length);
const pick=async f=>{const w=p.waitForEvent('filechooser');await p.click('#importBtn');await(await w).setFiles(f)};
await pick(file('one.csv','Case number,Diagnosis\nMADEUP-1,Lipoma\n'));await p.waitForSelector('text=1 added.');assert.equal(await count(),1);
await pick(file('b.json',JSON.stringify({app:'case-index',version:1,cases:[{id:'x1',caseNumber:'MADEUP-2',diagnosis:'Schwannoma'}]})));await p.waitForFunction(()=>state.cases.length===2);
await pick(file('bad.json','{}'));await p.waitForSelector('text=That is not a Case Database backup file.');assert.equal(await count(),2,'a wrong file changes nothing');
assert.equal(await p.evaluate(()=>document.querySelector('#dlg').open),false,'goes straight to the cases');assert(await p.isVisible('text=MADEUP-1')&&await p.isVisible('text=MADEUP-2'));
if(shots)for(const m of ['light','dark']){await p.screenshot({path:OUT+`/import-button-${m}.png`});await p.click('#themeBtn')}
// view-only copies can't import
await p.click('#dataBtn');const w=p.waitForEvent('download');await p.locator('#dlg button').filter({hasText:/view-only/i}).first().click();const copy=OUT+'/import-button-view-only.html';await(await w).saveAs(copy);
const v=await x.newPage();await v.goto('file://'+copy);assert(await v.isVisible('text=MADEUP-1'));assert.equal(await v.locator('#importBtn:visible').count(),0,'no import button in view-only copies');fs.unlinkSync(copy);
assert.deepEqual(errs,[]);console.log('IMPORT BUTTON PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)});

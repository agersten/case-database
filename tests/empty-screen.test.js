const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium}=require('./lib.js'),assert=require('assert');const U=APP;(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:520}});p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(U);assert.equal(await p.textContent('.empty p'),'Add your first case, import from backup file or CSV, or load 30 made-up sample cases to see how the views work. You can remove them in one click. More details in Backup and sharing menu.');if(process.env.SHOTS)await p.screenshot({path:OUT+'/empty.png'});await p.setViewportSize({width:390,height:800});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
// three matching buttons; Import takes the same files as Backup and sharing, then shows the cases
const btns=p.locator('.empty button');assert.deepEqual(await btns.allTextContents(),['Add case','Import','Load sample cases']);
assert.equal(await btns.evaluateAll(l=>new Set(l.map(e=>getComputedStyle(e).backgroundColor+getComputedStyle(e).color+getComputedStyle(e).fontWeight)).size),1);
const pick=async f=>{const w=p.waitForEvent('filechooser');await p.click('.empty button:text-is("Import")');await(await w).setFiles(f)};
const file=(name,text)=>({name,mimeType:'text/plain',buffer:Buffer.from(text)}),count=()=>p.evaluate(()=>state.cases.length),open=()=>p.evaluate(()=>document.querySelector('#dlg').open);
await pick(file('bad.json','{}'));await p.waitForSelector('text=That is not a Case Database backup file.');assert.equal(await count(),0);assert(await p.isVisible('.empty'),'still on the empty screen');
await pick(file('two.csv','Case number,Diagnosis\nMADEUP-1,Lipoma\nMADEUP-2,Schwannoma\n'));await p.waitForSelector('text=2 added.');assert.equal(await count(),2);assert.equal(await open(),false,'goes straight to the cases');assert(await p.isVisible('text=MADEUP-1'));
await p.evaluate(()=>commit(s=>{s.cases=[]},0));
await pick(file('b.json',JSON.stringify({app:'case-index',version:1,cases:[{id:'x1',caseNumber:'MADEUP-3',diagnosis:'Lipoma'}]})));await p.waitForSelector('text=1 added.');assert.equal(await count(),1);assert.equal(await open(),false);
await p.click('#dataBtn');await p.setInputFiles('#dlg input[type=file]',file('more.csv','Case number,Diagnosis\nMADEUP-4,Lipoma\n'));await p.waitForFunction(()=>state.cases.length===2);assert.equal(await open(),true,'Choose file still returns to the menu');
assert.deepEqual(errs,[]);console.log('EMPTY PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})

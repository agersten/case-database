const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
process.env.ALL30='1';const {chromium,setFilter}=require('./lib.js'),assert=require('assert');const U=APP,shots=!!process.env.SHOTS;(async()=>{const b=await chromium.launch();const x=await b.newContext({viewport:{width:1280,height:850},deviceScaleFactor:2});const p=await x.newPage();p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(U);await p.click('text=Load sample cases');await p.waitForTimeout(150);await p.evaluate(()=>{document.querySelector('#toast').hidden=true});
const num=()=>p.$eval('#dlg .bignum',e=>e.textContent.trim()),pos=()=>p.textContent('.step span'),rows=()=>p.$$eval('tbody tr .slide',a=>a.map(e=>e.textContent));
const walk=async want=>{const got=[await num()];while(await p.isEnabled('#nextCase')){await p.click('#nextCase');got.push(await num());assert.equal(await pos(),`${got.length} of ${want.length}`)}assert.deepEqual(got,want);for(let i=want.length-2;i>=0;i--){await p.click('#prevCase');assert.equal(await num(),want[i])}assert(await p.isDisabled('#prevCase'))};
// sorted by diagnosis, both directions
for(let i=0;i<2;i++){await p.click('#sort-diagnosis');const want=await rows();assert.equal(want.length,30);await p.click('tbody tr:first-child td.diagnosis');await walk(want);await p.keyboard.press('Escape')}
// filtered + sorted
await setFilter(p,'organSystem','Thoracic');const f=await rows();assert(f.length>2&&f.length<30);await p.click('tbody tr:first-child .slide');await walk(f);
// keyboard, incl. at the ends and after click focus; arrows hold still
const box=()=>p.$eval('#nextCase',e=>{const r=e.getBoundingClientRect();return [r.left,r.top]});const b0=await box();
await p.keyboard.press('ArrowLeft');assert.equal(await num(),f[0]);await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight');assert.equal(await num(),f[2]);await p.keyboard.press('ArrowLeft');assert.equal(await num(),f[1]);assert.deepEqual(await box(),b0);
if(shots){await p.mouse.move(2,2);await p.evaluate(()=>dlg.focus());await p.screenshot({path:OUT+'/step-light.png'})}
// an edit that drops the case from the filter keeps the place; arrows type normally in the edit window
await p.click('dialog >> text=Edit');await p.keyboard.press('ArrowRight');assert(await p.locator('#dlg form').count());await p.evaluate(()=>commit(s=>{s.cases.find(c=>c.id===shownCase).organSystem='Skin'}));await p.click('text=Save changes');assert.equal(await num(),f[1]);assert.equal(await pos(),`2 of ${f.length}`);await p.keyboard.press('ArrowRight');assert.equal(await num(),f[2]);
// deleted elsewhere: skipped
await p.evaluate(n=>commit(s=>{s.cases=s.cases.filter(c=>c.caseNumber!==n)}),f[1]);await p.keyboard.press('ArrowLeft');assert.equal(await num(),f[0]);await p.keyboard.press('Escape');
// reopening uses the new list; a single case has no arrows
const g=await rows();assert.equal(g.length,f.length-1-0);await p.fill('#q',g[0]);await p.waitForTimeout(250);await p.click('tbody .slide');assert.equal(await p.locator('.step').count(),0);await p.keyboard.press('ArrowRight');assert.equal(await num(),g[0]);await p.keyboard.press('Escape');await p.click('#clear');
// By diagnosis: top to bottom as on the page
await p.click('nav [data-view=browse]');await p.click('#foldAll');const w=await p.$$eval('.organ .slide',a=>a.map(e=>e.textContent));assert.equal(w.length,29);await p.click('.organ .slide >> nth=0');await walk(w);await p.keyboard.press('Escape');
await p.click('#themeBtn');await p.click('.organ .slide >> nth=0');if(shots){await p.mouse.move(2,2);await p.evaluate(()=>dlg.focus());await p.screenshot({path:OUT+'/step-dark.png'})}
await p.setViewportSize({width:390,height:780});assert.equal(await p.evaluate(()=>dlg.scrollWidth-dlg.clientWidth),0);
assert.deepEqual(errs,[]);console.log('STEP PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})

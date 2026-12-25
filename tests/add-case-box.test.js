const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium}=require('./lib.js'),assert=require('assert');const U=APP,shots=!!process.env.SHOTS;(async()=>{const b=await chromium.launch();const x=await b.newContext({viewport:{width:1280,height:800},deviceScaleFactor:shots?2:1});const p=await x.newPage();p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message));let ask=[],ans=true;p.on('dialog',d=>{ask.push(d.message());ans?d.accept():d.dismiss()});
await p.goto(U);const open=()=>p.evaluate(()=>dlg.open),F=l=>p.locator('#add').getByLabel(l).first(),A='nav [data-view=add]',off=()=>p.mouse.click(12,400),n=()=>p.evaluate(()=>state.cases.length);
// from the empty screen; blank form closes with no question, three ways
await p.click('.empty >> text=Add case');assert(await open());assert(await p.evaluate(()=>document.activeElement.id.endsWith('caseNumber')));await off();assert(!await open());
await p.click('text=Load sample cases');await p.waitForTimeout(100);await p.evaluate(()=>{document.querySelector('#toast').hidden=true});
await p.click(A);if(shots)await p.screenshot({path:OUT+'/addbox-light.png'});await p.keyboard.press('Escape');assert(!await open());await p.click(A);await p.click('#add >> text="Close"');assert(!await open());assert.equal(ask.length,0);
// typed: asks; Cancel keeps it, OK discards it
await p.click(A);await F('Case number').fill('N1');await F('Stains and IHC').fill('ER+');ans=false;await off();assert(await open());assert.match(ask.pop(),/not been saved/);assert.equal(await F('Case number').inputValue(),'N1');await p.click('#add >> text="Close"');assert(await open());assert.equal(ask.length,1);
// drag a selection out, click inside
const r=await p.evaluate(()=>dlg.getBoundingClientRect().toJSON());ask=[];await p.mouse.move(r.left+60,r.top+100);await p.mouse.down();await p.mouse.move(12,400,{steps:4});await p.mouse.up();await p.mouse.click(r.left+6,r.top+6);assert(await open());assert.equal(ask.length,0);
ans=true;await off();assert(!await open());assert.equal(ask.length,1);await p.click(A);assert.equal(await F('Case number').inputValue(),'');assert.equal(await p.locator('#add .tag').count(),0);assert.equal(await n(),8);
// error text doesn't linger
await p.click('#add .primary');assert.match(await p.textContent('#add'),/Enter a case number/);await off();await p.click(A);assert(!/Enter a (case|diag)/.test(await p.textContent('#add')));
// save several, box stays; table behind updates; closing after saving asks nothing
ask=[];for(const k of ['N1','N2']){await F('Case number').fill(k);await F('Diagnosis').fill('Nevus');await p.keyboard.press('Control+Enter');assert(await open());assert.match(await p.textContent('#toast'),new RegExp('Saved '+k))}assert(await p.isVisible('dialog #toast'));assert(await p.evaluate(()=>{const t=document.querySelector('#toast').getBoundingClientRect();return [...document.querySelectorAll('#add input,#add button,#add label')].every(e=>{const r=e.getBoundingClientRect();return !r.width||r.top>=t.bottom||r.bottom<=t.top||r.left>=t.right||r.right<=t.left})}),'message covers nothing');if(shots){await p.evaluate(()=>{document.documentElement.dataset.theme='dark'});await F('Case number').fill('S26-104');await F('Diagnosis').fill('Melanoma');await p.screenshot({path:OUT+'/addbox-dark.png'});await F('Case number').fill('');await F('Diagnosis').fill('')}
await off();assert(!await open());assert.equal(ask.length,0);assert.equal(await n(),10);assert(await p.isVisible('.slide:text-is("N2")'));
// keep ticked: kept fields don't count as unsaved
await p.click(A);await p.getByLabel('for the next case').check();await F('Case number').fill('N3');await F('Diagnosis').fill('Nevus');await F('Organ system').fill('Skin');await p.click('#add .primary');await off();assert(!await open());assert.equal(ask.length,0);await p.click(A);assert.equal(await F('Organ system').inputValue(),'Skin');await off();
// stays on the page and scroll place it was opened from; other windows unaffected; arrows type normally
await p.click('nav [data-view=browse]');await p.click(A);await p.keyboard.press('ArrowRight');await off();assert.equal(await p.getAttribute('nav [data-view=browse]','aria-current'),'page');await p.click('nav [data-view=table]');
await p.click('.slide:text-is("N3")');await p.click('dialog >> text="Edit"');await off();assert(await open());await p.keyboard.press('Escape');
// storage refuses: said inside the box, typing kept
await p.click(A);await F('Case number').fill('N4');await F('Diagnosis').fill('D');await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw 1}});await p.click('#add .primary');assert(await p.isVisible('dialog #toast'));assert.match(await p.textContent('#toast'),/NOT saved/);assert.equal(await F('Case number').inputValue(),'N4');
for(const [w,h] of [[390,780],[340,600]]){await p.setViewportSize({width:w,height:h});const m=await p.evaluate(()=>[dlg.scrollWidth-dlg.clientWidth,dlg.getBoundingClientRect().right<=innerWidth]);assert(m[0]<=0&&m[1],w+'')}
assert.deepEqual(errs,[]);console.log('ADDBOX PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})

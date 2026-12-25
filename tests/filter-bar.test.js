const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium}=require('./lib.js'),assert=require('assert');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:640}});p.setDefaultTimeout(5000);
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));
await p.goto(APP);await p.click('text=Load sample cases');
const chips=()=>p.locator('.chip').allTextContents(),filtered=()=>p.evaluate(()=>document.querySelector('#status').classList.contains('filtered'));
assert(!await filtered());assert(!await p.isVisible('#clear'));assert(!await p.isVisible('#flag'));
await require('./lib.js').setFilter(p,'organSystem','Thoracic');await p.fill('#q','p40');assert.deepEqual(await chips(),['Search: p40×','Organ system: Thoracic×']);assert(await filtered());assert.equal(await p.textContent('#count'),'3 of 8 cases');
await require('./lib.js').setFilter(p,'site','Lung');assert.equal(await p.locator('#tools .on').count(),3);
await p.click('.chip:has-text("Organ: ")');assert.equal(await p.textContent('#count'),'3 of 8 cases');assert.equal(await p.locator('#menu-site input:checked').count(),0);
await p.click('.chip:has-text("Search")');assert.deepEqual(await chips(),['Organ system: Thoracic×']);
await p.click('nav [data-view=browse]');assert(await p.isVisible('#clear'));await p.click('nav [data-view=add]');await p.click('nav [data-view=table]');assert(await filtered());
await p.fill('#q','zzz <b>');assert(await p.isVisible('#clear'));await p.click('#clear');assert(!await filtered());assert.equal(await p.locator('#tools .on').count(),0);assert.equal(await p.textContent('#count'),'8 cases');
// stays in view when scrolled, along with the select bar
await p.fill('#q','a');await p.click('#selectBtn');await p.setViewportSize({width:1280,height:420});await p.evaluate(()=>scrollTo(0,400));const y=await p.evaluate(()=>[document.querySelector('#status').getBoundingClientRect().top,document.querySelector('#pickBar').getBoundingClientRect().top,scrollY]);assert(y[2]>200&&y[0]>=0&&y[0]<5&&y[1]>y[0],String(y));
await p.setViewportSize({width:390,height:800});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(errs,[]);console.log('FILTER PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})

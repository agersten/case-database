// The checkboxes are always there, and ticking one never moves anything. SHOTS=1 saves pictures.
const {APP,OUT,chromium,setFilter}=require('./lib.js'),assert=require('assert'),fs=require('fs');
(async()=>{const b=await chromium.launch(),x=await b.newContext({viewport:{width:1280,height:640},deviceScaleFactor:2});x.setDefaultTimeout(5000);
const p=await x.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));const shot=async n=>{if(process.env.SHOTS){await p.evaluate(()=>{document.querySelector('#toast').hidden=true});await p.screenshot({path:OUT+'/tick-'+n+'.png'})}};
const n=()=>p.locator('tr.picked').count(),box=i=>p.locator('td.box').nth(i),btns=()=>p.isVisible('#pickEdit');
await p.goto(APP);assert(!await p.isVisible('#listBar'),'nothing above the empty screen');await p.click('text=Load sample cases');
assert(await p.isVisible('#pickAll'));assert.equal(await p.locator('td.box').count(),8);assert.equal(await p.getByText('Select cases').count(),0);
// nothing moves, at any width, with or without filters
const where=()=>p.evaluate(()=>[...document.querySelectorAll('th,tbody tr:first-child td,#count,#csvBtn,#flt-columns,.chip,#clear')].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top+scrollY,r.width,r.height].map(Math.round).join()}).join(' ')),chips=[];
for(const f of [0,1,2]){if(f===1)await setFilter(p,'organSystem','Thoracic','Gastrointestinal');if(f===2)await p.fill('#q','a');
 for(const w of [1280,1024,768,390,360]){await p.setViewportSize({width:w,height:640});await p.evaluate(()=>scrollTo(0,0));const a=await where();await shot(f+'-'+w);await box(0).click();assert(await btns());assert.equal(await where(),a,`moved: ${f} filters, ${w} wide`);await shot(f+'-'+w+'-ticked');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),'too wide at '+w);await box(0).click();assert(!await btns())}}
await p.setViewportSize({width:1280,height:640});
// the row above the list stays on one line at 1280, with Columns last
assert(await p.evaluate(()=>{const y=i=>{const r=document.querySelector(i).getBoundingClientRect();return r.top+r.height/2};return ['#pickEdit','#csvBtn','#flt-columns'].every(i=>Math.abs(y(i)-y('#count'))<2)}));
// any change to the search or filters unticks everything, including cases still on screen
await p.click('#clear');for(const [what,change] of [['search',()=>p.fill('#q','p40')],['longer search',()=>p.fill('#q','p40-')],['filter on',()=>setFilter(p,'organSystem','Thoracic')],['chip off',()=>p.locator('.chip').first().click()],['clear all',()=>p.click('#clear')]]){await box(0).click();assert.equal(await n(),1);await change();assert.equal(await n(),0,what);assert(!await btns(),what);assert.equal(await p.evaluate(()=>pick.size),0)}
await setFilter(p,'stains','TTF-1+','p40-');await box(0).click();await p.click('#flt-stains');await p.click('#menu-stains .all label:last-child');await p.keyboard.press('Escape');assert.equal(await n(),0,'AND');await p.click('#clear');
// sorting and hiding a column don't
await box(0).click();const id=await p.locator('tr.picked').getAttribute('data-id');await p.click('#sort-diagnosis');assert.equal(await p.locator('tr.picked').getAttribute('data-id'),id);await p.click('#flt-columns');await p.locator('#menu-columns label').first().click();await p.keyboard.press('Escape');assert.equal(await n(),1);
// clicking the rest of a row opens the case even with others ticked, and the ticks are still there after
await p.locator('td.site').nth(4).click();assert(await p.isVisible('#dlg'));await p.keyboard.press('Escape');assert.equal(await n(),1);await p.locator('td.diagnosis div').nth(3).click();assert(await p.isVisible('#dlg'));await p.keyboard.press('Escape');assert.equal(await n(),1);
// the box at the top ticks only what the filter shows
await p.click('#pickAll');await p.click('#pickAll');if(await n())await p.click('#pickAll');await p.fill('#q','p40');const shown=await p.locator('tbody tr').count();assert(shown<8);await p.click('#pickAll');assert.equal(await p.evaluate(()=>pick.size),shown);
// a ticked case that an edit takes out of the filter is not left ticked out of sight
await p.click('#clear');await setFilter(p,'organSystem','Thoracic');await box(0).click();await p.click('#pickEdit');await p.locator('#dlg input').nth(2).fill('Skin');await p.click('#dlg form .btn.primary');assert.equal(await p.evaluate(()=>pick.size),0);assert(!await btns());await p.click('#clear');
// deleting everything, then Undo
await p.click('#pickAll');await p.click('#pickDelete');await p.click('#bDelete');assert(await p.isVisible('text=No cases yet'));await p.click('#toast button');assert.equal(await p.locator('tbody tr').count(),8);assert.equal(await n(),0);
await box(0).click();await p.click('#themeBtn');await setFilter(p,'organSystem','Thoracic');await box(0).click();await shot('dark');
// view-only copies have no checkboxes
const copy=await p.evaluate(()=>SHELL.replace(/(<script type="application\/json" id="embedded">)null/,(m,a)=>a+JSON.stringify({made:new Date().toISOString(),cases:state.cases}).replace(/</g,'\\u003c')));
const f=OUT+'/tick-view-only.html';fs.writeFileSync(f,copy);const v=await x.newPage();v.on('pageerror',e=>errs.push(e.message));await v.goto('file://'+f);await v.waitForSelector('html[data-ready]',{state:'attached'});assert(await v.evaluate(()=>!!viewer));assert.equal(await v.locator('td.box,#pickAll').count(),0);assert(!await v.isVisible('#pickEdit'));await v.locator('td.site').first().click();assert(await v.isVisible('#dlg'));fs.unlinkSync(f);
assert.deepEqual(errs,[]);console.log('TICK PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)});

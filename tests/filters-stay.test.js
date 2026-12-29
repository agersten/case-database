// The search and filters stay in view while scrolling, except in a small window. Changing one goes to the first match without moving the filters.
process.env.ALL30='1';const {chromium,APP,OUT}=require('./lib.js'),assert=require('assert');const shots=!!process.env.SHOTS;(async()=>{const b=await chromium.launch();const p=await(await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:shots?2:1})).newPage();p.setDefaultTimeout(5000);
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto(APP);await p.click('text=Load sample cases');await p.waitForTimeout(150);
const top=s=>p.locator(s).first().evaluate(e=>e.getBoundingClientRect().top),y=()=>p.evaluate(()=>scrollY),to=async n=>{await p.evaluate(n=>scrollTo(0,n),n);await p.waitForTimeout(100)};
const seen=s=>p.locator(s).first().evaluate(e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!h&&(e===h||e.contains(h))});
// the first case sits right under the column titles
const first=async l=>{await p.waitForTimeout(100);const g=await p.evaluate(()=>document.querySelector('tbody tr').getBoundingClientRect().top-document.querySelector('thead th').getBoundingClientRect().bottom);assert(Math.abs(g)<=2,l+' '+g)};
const shot=async n=>{if(!shots)return;await p.evaluate(()=>{document.querySelector('#toast').hidden=true});await p.screenshot({path:`${OUT}/${n}.png`})};
await to(700);assert(await seen('#q')&&await seen('#flt-recut'),'in view');assert(Math.abs(await top('#q')-8)<1,'search stays put');await shot('stay-light');
// clicking a filter and ticking: menu stays put, list starts again
await p.click('#flt-specimen');await p.waitForTimeout(50);assert.equal(await y(),700);const m=await top('#menu-specimen');await shot('stay-menu');
const opt=t=>p.click(`#menu-specimen label:has-text("${t}")`);
await opt('Resection');await first('ticked');assert(await seen('#menu-specimen label'));assert(Math.abs(await top('#menu-specimen')-m)<1,'menu stays put');
await opt('Resection');await opt('Core biopsy');await p.waitForTimeout(100);assert(Math.abs(await top('#menu-specimen')-m)<1,'menu stays put');
await p.keyboard.press('Escape');await p.evaluate(()=>clearAll());
// few matches: nothing jumps, and the spare room goes once back at the top
await to(700);await p.click('#q');await p.keyboard.type('fibroadenoma',{delay:15});await p.waitForTimeout(100);assert(Math.abs(await top('#q')-8)<1,'search stays put');await first('few');await shot('stay-few');
await to(0);assert(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),'no spare room');
await p.click('#clear');await to(700);await p.keyboard.press('Tab');
// no match at all
await p.click('#q');await p.keyboard.type('zzzz');await p.waitForTimeout(100);assert(Math.abs(await top('#q')-8)<1,'search stays put');await p.click('#clear');await first('cleared');
// the / key, and typing or tabbing, never move the page by themselves
await to(700);await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('/');assert.equal(await p.evaluate(()=>document.activeElement.id),'q');assert.equal(await y(),700);
await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.waitForTimeout(100);assert.equal(await y(),700);
// removing a chip
await p.fill('#q','carcinoma');await to(300);await p.click('.chip');await first('chip');
// sorting, ticking and the other tab
await to(500);await p.click('td.box >> nth=12');assert.equal(await y(),500);await p.click('#pickAll');await p.click('#pickAll');
await p.click('nav [data-view=browse]');assert.equal(await y(),0);await p.fill('#q','a');await to(600);assert(await seen('#q'));await p.keyboard.type('b');await p.waitForTimeout(100);assert(Math.abs(await top('#q')-8)<1,'search stays put');await p.evaluate(()=>clearAll());await p.click('nav [data-view=table]');
if(shots){await p.click('#themeBtn');await p.click('#flt-organSystem');await p.click('#menu-organSystem label:has-text("Thoracic")');await p.click('#menu-organSystem label:has-text("Breast")');await p.keyboard.press('Escape');await to(500);await shot('stay-dark');await p.click('#clear')}
// a small window: they scroll away as before, and choosing them with the keyboard goes back up
for(const [w,h] of [[1280,450],[800,720],[390,800]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(100);await to(900);const n=w+'x'+h;
 assert(await p.evaluate(()=>document.querySelector('#tools').getBoundingClientRect().bottom<=0),n+' scrolls away');assert(await top('#listBar')<5&&await top('#listBar')>=0,n);await shot('stay-'+n);
 await p.evaluate(()=>document.activeElement.blur());await p.keyboard.press('/');await p.waitForTimeout(100);assert.equal(await y(),0,n);assert(await seen('#q'),n);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),n)}

assert.deepEqual(errs,[]);console.log('STAY PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})

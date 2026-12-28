// Shift+click in a filter menu ticks or unticks everything in between.
const {APP,chromium}=require('./lib.js'),assert=require('assert');
(async()=>{const b=await chromium.launch(),x=await b.newContext({viewport:{width:1280,height:800}});x.setDefaultTimeout(5000);
const p=await x.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(APP);await p.click('text=Load sample cases');
const row=(k,i)=>p.locator('#menu-'+k+' .opts label:visible').nth(i),on=k=>p.$$eval('#menu-'+k+' .opts input',e=>e.flatMap((i,n)=>i.checked?[n]:[]));
const click=(k,i,shift)=>row(k,i).locator('span').click(shift?{modifiers:['Shift']}:{});
const total=await p.locator('#menu-stains .opts input').count();assert(total>12);
// down, then the cases shown match; no words get highlighted
await p.click('#flt-stains');await click('stains',2);await click('stains',5,true);assert.deepEqual(await on('stains'),[2,3,4,5]);
assert.equal(await p.evaluate(()=>String(getSelection())),'');assert.equal(await p.locator('.chip').count(),4);
const want=await p.evaluate(()=>{const l=[...document.querySelectorAll('#menu-stains .opts input:checked')].map(i=>i.value);return state.cases.filter(c=>c.stains.some(s=>l.includes(norm(s)))).length});assert.equal(await p.textContent('#count'),want+' of 8 cases');
// unticking a run, upward, clicking the box itself
await row('stains',4).locator('input').click();await row('stains',3).locator('input').click({modifiers:['Shift']});assert.deepEqual(await on('stains'),[2,5]);
// a plain click still changes just one
await click('stains',8);assert.deepEqual(await on('stains'),[2,5,8]);await click('stains',6,true);assert.deepEqual(await on('stains'),[2,5,6,7,8]);
// closing the menu forgets the starting point, so nothing unexpected gets ticked
await p.keyboard.press('Escape');await p.click('#flt-stains');await click('stains',11,true);assert.deepEqual(await on('stains'),[2,5,6,7,8,11]);await p.keyboard.press('Escape');await p.click('#clear');
// Blank can be part of a run with OR, never with AND; Not blank never is
await p.click('#flt-stains');await click('stains',0);await click('stains',3,true);assert.deepEqual(await on('stains'),[0,2,3]);
await p.click('#menu-stains .all label:has-text("AND")');assert.deepEqual(await on('stains'),[2,3]);await click('stains',5);await click('stains',4,true);assert.deepEqual(await on('stains'),[2,3,4,5]);
await click('stains',0,true);assert.deepEqual(await on('stains'),[0]);await p.keyboard.press('Escape');await p.click('#clear');
// with the Find box in use, choices out of sight are left alone
await p.click('#flt-stains');await p.fill('#menu-stains .find','1');const seen=await p.$$eval('#menu-stains .opts label',e=>e.flatMap((l,n)=>l.hidden?[]:[n]));
const last=seen.length-1;assert(last>0&&seen[last]-seen[0]>last,'some hidden in between');await click('stains',0);await click('stains',last,true);assert.deepEqual(await on('stains'),seen);await p.keyboard.press('Escape');await p.click('#clear');
// every other filter too
for(const k of ['organSystem','site','specimen','molecular']){await p.click('#flt-'+k);await click(k,2);await click(k,4,true);assert.deepEqual(await on(k),[2,3,4],k);await p.keyboard.press('Escape');await p.click('#clear')}
assert.deepEqual(errs,[]);console.log('FILTER SHIFT PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)});

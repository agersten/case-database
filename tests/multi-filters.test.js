const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium,setFilter}=require('./lib.js'),assert=require('assert');const U=APP,shots=!!process.env.SHOTS;(async()=>{const b=await chromium.launch();const x=await b.newContext({viewport:{width:1280,height:760},deviceScaleFactor:2});x.setDefaultTimeout(5000);const p=await x.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(U);await p.click('text=Load sample cases');await p.waitForTimeout(100);await p.evaluate(()=>{document.querySelector('#toast').hidden=true});
const count=()=>p.textContent('#count'),tick=(k,l)=>p.locator('#menu-'+k+' label',{hasText:l}).first().click(),open=k=>p.isVisible('#menu-'+k);
// two in one filter: either; across filters: both
await p.click('#flt-organSystem');await tick('organSystem','Thoracic');assert.equal(await count(),'3 of 8 cases');assert(await open('organSystem'),'stays open');await tick('organSystem','Skin');assert.equal(await count(),'4 of 8 cases');
if(shots)await p.screenshot({path:OUT+'/multi-1.png'});
// clicking a row only closes the menu
await p.locator('tbody tr').last().locator('td.diagnosis').click();assert(!await open('organSystem'));assert(!await p.evaluate(()=>dlg.open));
for(const k of ['specimen','stains','site','molecular'])await p.evaluate(k=>{const i=document.querySelector('#menu-'+k+' .opts input');i.click()},k);const cut=await p.$$eval('.flt>button span',e=>e.filter(x=>x.scrollWidth>x.clientWidth).map(x=>x.textContent));assert.deepEqual(cut,[],'cut off');for(const k of ['specimen','stains','site','molecular'])await p.evaluate(k=>document.querySelector('#menu-'+k+' .opts input').click(),k);
assert.deepEqual(await p.locator('.chip').allTextContents(),['Organ system: Thoracic×','Organ system: Skin×']);
await setFilter(p,'specimen','Excision','Resection');const n=parseInt(await count());assert(n>=1&&n<4,'and '+n);await p.click('.chip:has-text("Skin")');assert.equal(await p.locator('#menu-organSystem input:checked').count(),1);await p.click('#clear');
// stains: any, then all
await p.click('#flt-stains');const lab=['TTF-1+','Napsin A+','p40+'];const have=await p.evaluate(l=>[state.cases.filter(c=>c.stains.some(s=>l.includes(s))).length,state.cases.filter(c=>l.every(v=>c.stains.includes(v))).length],lab.slice(0,2));
const N=()=>p.locator('#menu-stains .opts input:checked').count(),all=()=>p.isVisible('#menu-stains .all');assert(!await all());await tick('stains','TTF-1+');assert(!await all());await tick('stains','Napsin A+');assert.equal(await count(),have[0]+' of 8 cases');
const bl=await p.evaluate(()=>state.cases.filter(c=>!c.stains.length).length);await tick('stains','None selected');assert.equal(await count(),have[0]+bl+' of 8 cases','blank adds in OR mode');
await p.click('#menu-stains .all');assert.equal(await N(),2);assert.equal(await count(),have[1]+' of 8 cases');assert.notEqual(have[0],have[1]);await tick('stains','p40+');assert.equal(await count(),'0 of 8 cases');await tick('stains','p40+');if(shots)await p.screenshot({path:OUT+'/multi-2.png'});
await p.click('#menu-stains .all');assert.equal(await count(),have[0]+' of 8 cases');await p.click('#menu-stains .all');await tick('stains','None selected');assert.equal(await N(),1);assert(!await all());assert.equal(await count(),bl+' of 8 cases');await tick('stains','TTF-1+');assert.equal(await N(),2);
await p.click('#flt-organSystem');assert.equal(await p.locator('#menu-organSystem .all').count(),0);
await p.keyboard.press('Escape');await p.click('#clear');assert.equal(await count(),'8 cases');
// opening another switches; keyboard
await p.click('#flt-site');await p.click('#flt-specimen');assert(!await open('site')&&await open('specimen'));await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowDown');await p.keyboard.press('Space');assert.equal(await p.locator('#tools .on').count(),1);await p.keyboard.press('Escape');assert(!await open('specimen'));assert.equal(await p.evaluate(()=>document.activeElement.id),'flt-specimen');
await p.keyboard.press('Enter');assert(await open('specimen'));for(let i=0;i<14;i++)await p.keyboard.press('Tab');assert(!await open('specimen'),'tab away closes');await p.click('#clear');
// long list gets a find box; every menu fits on screen, desktop and phone
await p.evaluate(()=>commit(s=>{for(let i=0;i<30;i++)s.cases.push({...s.cases[0],id:newId(),caseNumber:'L'+i,site:'Place '+i+(i===5?' with a very long descriptive name that keeps going and going':'')})}));await p.click('#flt-site');await p.fill('#menu-site .find','place 7');assert.equal(await p.locator('#menu-site .opts label:visible').count(),1);await tick('site','Place 7');assert.equal(await count(),'1 of 38 cases');await p.keyboard.press('Escape');
for(const w of [1280,768,390]){await p.setViewportSize({width:w,height:760});for(const k of ['organSystem','site','specimen','stains','molecular']){await p.click('#flt-'+k);const r=await p.evaluate(k=>{const r=document.querySelector('#menu-'+k).getBoundingClientRect();return [r.left,r.right,document.documentElement.clientWidth,document.documentElement.scrollWidth]},k);assert(r[0]>=0&&r[1]<=r[2]&&r[3]<=r[2],w+k+r);await p.keyboard.press('Escape')}}
await p.setViewportSize({width:1280,height:760});await p.click('#themeBtn');await p.click('#clear');await p.click('#flt-organSystem');await p.screenshot({path:OUT+'/multi-dark.png'});
assert.deepEqual(errs,[]);console.log('MULTI PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})

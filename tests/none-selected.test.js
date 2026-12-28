const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium}=require('./lib.js'),assert=require('assert');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:700}});p.setDefaultTimeout(5000);
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()=='error'&&errs.push(m.text()));
await p.goto(APP);await p.click('text=Load sample cases');
// one bare case, plus one saved before a category existed (key missing)
await p.evaluate(()=>{const s=JSON.parse(localStorage['caseIndex.v1']);s.cases.push({id:'x1',caseNumber:'BARE-1',diagnosis:'Foo',organSystem:'',site:'',specimen:'',stains:[],molecular:[],comments:'',added:'2026-01-01',updated:''},{id:'x2',caseNumber:'BARE-2',diagnosis:'Foo',added:'2026-01-01'});localStorage['caseIndex.v1']=JSON.stringify(s)});await p.reload();
const count=()=>p.textContent('#count'),pick=(k,l)=>require('./lib.js').setFilter(p,k,l),names=()=>p.locator('tbody .slide').allTextContents();
for(const [k,n] of [['organSystem',2],['site',2],['specimen',2],['stains',3],['molecular',4],['recut',4]]){await pick(k,'Blank');assert.equal(await count(),n+' of 10 cases',k);assert.match(await p.textContent('.chip'),/: Blank/);await p.click('#clear');
  await pick(k,'Not blank');assert.equal(await count(),10-n+' of 10 cases',k);assert.match(await p.textContent('.chip'),/: Not blank/);await p.click('#clear')}
// Not blank always stands alone; Blank can join single choices
const row=i=>p.locator('#menu-stains .opts label').nth(i),on=()=>p.$$eval('#menu-stains .opts input',e=>e.flatMap((i,n)=>i.checked?[n]:[]));
await p.click('#flt-stains');await row(0).click();await row(3).click();assert.deepEqual(await on(),[0,3]);await row(1).click();assert.deepEqual(await on(),[1]);await row(0).click();assert.deepEqual(await on(),[0]);await row(1).click();await row(4).click();assert.deepEqual(await on(),[4]);
await row(5).click();await p.click('#menu-stains .all label:has-text("AND")');await row(1).click();assert.deepEqual(await on(),[1]);assert(!await p.isVisible('#menu-stains .all'));await p.keyboard.press('Escape');await p.click('#clear');
assert.equal(await p.locator('#menu-columns').getByText('Not blank').count(),0);
await pick('molecular','Not blank');await pick('organSystem','Thoracic');assert.equal(await count(),'2 of 10 cases','works with other filters');await p.click('#clear');
await pick('molecular','Blank');await pick('organSystem','Thoracic');assert.deepEqual(await names(),['SAMPLE-03']);await p.click('.chip:has-text("Molecular")');assert.equal(await count(),'3 of 10 cases');await p.click('#clear');
await pick('organSystem','Blank');await p.click('nav [data-view=browse]');assert.match(await p.textContent('.organ h2'),/No organ system/);await p.click('nav [data-view=table]');
// fill the gaps with batch edit: list empties, filter stays, undo brings them back
await p.click('#pickAll');await p.click('#pickEdit');await p.selectOption('#bField','organSystem');await p.fill('#bValue','Skin');await p.click('#bGo');assert.equal(await count(),'0 of 10 cases');assert(await p.isVisible('.chip'));await p.click('#toast button');assert.equal(await count(),'2 of 10 cases');
assert.deepEqual(errs,[]);console.log('BLANK PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})

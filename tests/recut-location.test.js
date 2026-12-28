// Recut location: behaves like Organ, sits between Molecular and Comments, and older cases, backups and CSVs without it still work.
const {APP,OUT,chromium,setFilter,wipe}=require('./lib.js'),assert=require('assert'),fs=require('fs');
(async()=>{const b=await chromium.launch(),x=await b.newContext({viewport:{width:1280,height:850},acceptDownloads:true});x.setDefaultTimeout(5000);const p=await x.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
const count=()=>p.textContent('#count'),cases=()=>p.evaluate(()=>state.cases);
await p.goto(APP);await p.click('text=Load sample cases');await p.waitForTimeout(100);
const heads=(await p.locator('thead th button').allTextContents()).map(t=>t.replace(/ [▲▼]$/,''));assert.deepEqual(heads.slice(-3),['Molecular','Recut location','Comments']);
// the filters stay on one line, even with a number showing in each
const line=()=>p.$$eval('#tools > *',e=>new Set(e.map(x=>x.offsetTop)).size);assert.equal(await line(),1);
// filter: any of the ticked ones, no OR / AND switch; search and sort
const n=(await cases()).filter(c=>c.recut==='Teaching box 1').length,m=(await cases()).filter(c=>c.recut==='Office drawer').length;assert(n&&m);
await setFilter(p,'recut','Teaching box 1','Office drawer');assert.equal(await count(),n+m+' of 8 cases');assert.equal(await p.locator('#menu-recut .all').count(),0);assert.equal(await line(),1);await p.click('#clear');
await p.fill('#q','office drawer');assert.equal(await count(),m+' of 8 cases');await p.click('#clear');
await p.click('#sort-recut');assert.equal(await p.locator('td.recut').first().textContent(),'Conference set');
// add: suggested, existing spelling reused; shown on the case screen
await p.click('nav [data-view=add]');const a=p.locator('#add');await a.getByLabel('Case number',{exact:false}).fill('R-1');await a.getByLabel('Diagnosis',{exact:false}).fill('Nevus');const r=a.getByLabel('Recut location');
assert((await r.evaluate(e=>[...e.list.options].map(o=>o.value))).includes('Office drawer'));await r.fill('office DRAWER');await a.locator('.btn.primary').click();assert.equal((await cases()).find(c=>c.caseNumber==='R-1').recut,'Office drawer');await p.keyboard.press('Escape');
await p.click('tr:has-text("R-1") td.diagnosis');assert.match(await p.textContent('dialog.case dl'),/Recut locationOffice drawer/);await p.keyboard.press('Escape');
// batch: change to, with Undo
await p.click('#selectBtn');await p.click('#pickAll');await p.click('#pickEdit');await p.selectOption('#bField','recut');await p.fill('#bValue','Shelf 3');await p.click('#bGo');assert((await cases()).every(c=>c.recut==='Shelf 3'));await p.click('#toast button');assert.equal((await cases()).filter(c=>c.recut==='Teaching box 1').length,n);await p.click('#pickBar >> text=Done');
// CSV out and back in; then a CSV without the column
await p.click('#dataBtn');const [d]=await Promise.all([p.waitForEvent('download'),p.click('text=Save CSV')]);const f=OUT+'/recut.csv';await d.saveAs(f);assert.match(fs.readFileSync(f,'utf8').split('\n')[0],/Molecular,Recut location,Comments/);
await p.evaluate(wipe);await p.reload();await p.click('#dataBtn');await p.setInputFiles('dialog input[type=file]',f);await p.waitForFunction(()=>state.cases.length===9);assert.equal((await cases()).filter(c=>c.recut==='Teaching box 1').length,n);
fs.writeFileSync(f,'Case number,Diagnosis\nOLD-1,Lipoma');await p.setInputFiles('dialog input[type=file]',f);await p.waitForFunction(()=>state.cases.length===10);assert.equal((await cases()).find(c=>c.caseNumber==='OLD-1').recut,'');fs.unlinkSync(f);await p.keyboard.press('Escape');
// a case saved before this category existed can be opened, closed without a warning, and edited
await p.evaluate(()=>commit(s=>{s.cases.push({id:'old',caseNumber:'OLD-2',diagnosis:'Lipoma',organSystem:'',site:'',specimen:'',stains:[],molecular:[],comments:'Kept',added:'2026-01-01',updated:''})}));
await p.click('tr:has-text("OLD-2") td.diagnosis');await p.click('dialog >> text=Edit');await p.click('dialog >> text=Cancel');await p.click('dialog >> text=Edit');await p.locator('dialog').getByLabel('Recut location').fill('Shelf 9');await p.click('dialog >> text=Save changes');
const o=(await cases()).find(c=>c.id==='old');assert.equal(o.recut,'Shelf 9');assert.equal(o.comments,'Kept');
assert.deepEqual(errs,[]);console.log('RECUT PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)});

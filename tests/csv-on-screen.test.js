const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium,setFilter}=require('./lib.js'),assert=require('assert'),fs=require('fs');const U=APP,shots=!!process.env.SHOTS;(async()=>{const b=await chromium.launch();const x=await b.newContext({viewport:{width:1280,height:560},deviceScaleFactor:2,acceptDownloads:true});x.setDefaultTimeout(5000);const p=await x.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(U);await p.click('text=Load sample cases');await p.waitForTimeout(100);await p.evaluate(()=>{document.querySelector('#toast').hidden=true});
const save=async()=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click('#csvBtn')]);const t=fs.readFileSync(await d.path(),'utf8');return {name:d.suggestedFilename(),t,ids:[...t.matchAll(/^"?(SAMPLE-\d+)/gm)].map(m=>m[1])}};const screen=()=>p.locator('#results .slide').allTextContents();
assert(!await p.isVisible('#csvBtn'),'hidden when unfiltered');await setFilter(p,'organSystem','Thoracic','Skin');assert(await p.isVisible('#csvBtn'));
let r=await save();assert.match(r.name,/^case-database-filtered-.*\.csv$/);assert.deepEqual(r.ids,await screen());assert.equal(r.ids.length,4);console.log(JSON.stringify(r.t.slice(0,120)));assert.match(await p.textContent('#toast'),/Saved 4 cases/);
if(shots)await p.screenshot({path:OUT+'/csv.png'});
await p.click('#sort-diagnosis');await p.click('#sort-diagnosis');r=await save();assert.deepEqual(r.ids,await screen(),'follows sort');
await p.click('nav [data-view=browse]');await p.click('#foldAll');r=await save();assert.deepEqual(r.ids,await screen(),'browse order');assert.equal(r.ids.length,4);
await p.fill('#q','zzzz');assert(!await p.isVisible('#csvBtn'));await p.click('#clear');await p.click('nav [data-view=table]');await p.fill('#q','p40');r=await save();assert.deepEqual(r.ids,await screen());await p.locator('td.box input').first().click();r=await save();assert.deepEqual(r.ids,await screen(),'ticks make no difference');await p.click('#clear');
// the full CSV still has everything, and a filtered file imports again
await p.fill('#q','p40');await p.click('#dataBtn');const [d]=await Promise.all([p.waitForEvent('download'),p.click('dialog >> text=Save CSV')]);assert.equal([...fs.readFileSync(await d.path(),'utf8').matchAll(/^"?SAMPLE-/gm)].length,8);await p.keyboard.press('Escape');
const y=await b.newContext();const q=await y.newPage();await q.goto(U);await q.click('#dataBtn');await q.setInputFiles('dialog input[type=file]',{name:'a.csv',mimeType:'text/csv',buffer:Buffer.from(r.t)});await q.waitForTimeout(400);assert.equal(await q.evaluate(()=>state.cases.length),r.ids.length);
for(const w of [1024,768,390]){await p.setViewportSize({width:w,height:700});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'w'+w)}
assert.deepEqual(errs,[]);console.log('CSV PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})

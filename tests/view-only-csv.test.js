// View-only copies can save a CSV of everything or of what is on screen, and never give away case numbers, comments or dates that were left out.
const {APP,OUT,chromium,setFilter}=require('./lib.js'),assert=require('assert'),fs=require('fs');
(async()=>{const b=await chromium.launch();const x=await b.newContext({viewport:{width:1280,height:640},deviceScaleFactor:2,acceptDownloads:true});x.setDefaultTimeout(5000);const errs=[];
const p=await x.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(APP);await p.click('text=Load sample cases');await p.waitForTimeout(100);
const down=async(pg,sel)=>{const [d]=await Promise.all([pg.waitForEvent('download'),pg.click(sel)]);return {name:d.suggestedFilename(),t:fs.readFileSync(await d.path(),'utf8')}};
const ids=t=>[...t.matchAll(/^"?((?:SAMPLE-|Example )\d+)/gm)].map(m=>m[1]),screen=pg=>pg.locator('#results .slide').allTextContents();
const copy=async(tag,numbers,comments)=>{await p.click('#dataBtn');await p.setChecked('#inc-caseNumber',numbers);await p.setChecked('#inc-comments',comments);const d=await down(p,'dialog >> text=Save view-only copy');await p.keyboard.press('Escape');
  const f=`${OUT}/view-csv-${tag}-${process.pid}.html`;fs.writeFileSync(f,d.t);const v=await x.newPage();v.on('pageerror',e=>errs.push(e.message));await v.goto('file://'+f);await v.waitForSelector('html[data-ready]',{state:'attached'});fs.unlinkSync(f);return v};
assert(!await p.isVisible('#csvBtn'),'main app is unchanged when nothing is filtered');
// with numbers: everything, then filtered, sorted and grouped
const v=await copy('full',true,true);assert.equal(await v.textContent('#csvBtn'),'Save all as CSV');
let r=await down(v,'#csvBtn');assert.match(r.name,/^case-database-\d.*\.csv$/);assert.equal(ids(r.t).length,8);assert.deepEqual(ids(r.t),await screen(v));assert(r.t.includes('Made-up example'));assert(!/Added/.test(r.t.split('\r\n')[0]),'no date added');
await v.click('#sort-diagnosis');r=await down(v,'#csvBtn');assert.deepEqual(ids(r.t),await screen(v),'follows sort');
await setFilter(v,'organSystem','Thoracic','Skin');assert.equal(await v.textContent('#csvBtn'),'Save these as CSV');r=await down(v,'#csvBtn');assert.match(r.name,/^case-database-filtered-/);assert.equal(ids(r.t).length,4);assert.deepEqual(ids(r.t),await screen(v));
await v.click('nav [data-view=browse]');await v.click('#foldAll');r=await down(v,'#csvBtn');assert.deepEqual(ids(r.t),await screen(v),'grouped order');
await v.fill('#q','zzzz');assert(!await v.isVisible('#csvBtn'),'nothing to save');
// without numbers or comments: they are in neither the file nor any CSV
const n=await copy('private',false,false),src=await n.evaluate(()=>document.querySelector('#embedded').textContent);
for(const [what,t] of [['file',src],['all',(await down(n,'#csvBtn')).t],['filtered',(await setFilter(n,'organSystem','Thoracic'),await down(n,'#csvBtn')).t]]){assert(!/SAMPLE-/.test(t),what+': no real numbers');assert(!/Made-up example/.test(t),what+': no comments');assert(/Example \d/.test(t),what)}
r=await down(n,'#csvBtn');assert.deepEqual(ids(r.t),await screen(n));
if(process.env.SHOTS){await n.waitForTimeout(5500);for(const m of ['light','dark']){await n.evaluate(m=>{if((getComputedStyle(document.body).backgroundColor==='rgb(12, 12, 12)')!==(m==='dark'))document.querySelector('#themeBtn').click()},m);await n.click('#clear').catch(()=>{});await n.mouse.move(5,600);await n.screenshot({path:`${OUT}/view-csv-${m}-all.png`});await setFilter(n,'organSystem','Thoracic');await n.screenshot({path:`${OUT}/view-csv-${m}-filtered.png`})}await n.click('#clear')}
else await n.click('#clear');
for(const w of [1024,768,390]){await n.setViewportSize({width:w,height:700});assert(await n.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'fits at '+w)}
assert.deepEqual(errs,[]);console.log('PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)});

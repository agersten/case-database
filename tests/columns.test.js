// Show and hide columns in the table. SHOTS=1 saves pictures.
const {APP,OUT,chromium,setFilter}=require('./lib.js'),assert=require('assert'),fs=require('fs');
(async()=>{const b=await chromium.launch(),x=await b.newContext({viewport:{width:1280,height:640},deviceScaleFactor:2,acceptDownloads:true});x.setDefaultTimeout(5000);
const p=await x.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));const shot=async n=>{if(process.env.SHOTS){await p.evaluate(()=>{document.querySelector('#toast').hidden=true});await p.screenshot({path:OUT+'/columns-'+n+'.png'})}};
const ALL=['Case number','Diagnosis','Organ system','Organ','Specimen type','Stains and IHC','Molecular','Recut location','Comments'];
const heads=async(q=p)=>(await q.locator('thead th button').allTextContents()).map(t=>t.replace(/ [▲▼]$/,'')),link=()=>p.textContent('#flt-columns'),color=()=>p.$eval('#flt-columns',e=>getComputedStyle(e).color);
const tick=l=>p.locator('#menu-columns label').filter({hasText:new RegExp('^'+l+'$')}).click(),isOpen=()=>p.isVisible('#menu-columns');
await p.goto(APP);assert(!await p.isVisible('#flt-columns'),'no link with no cases');await p.click('text=Load sample cases');await p.waitForTimeout(100);
const saved=()=>p.evaluate(()=>JSON.stringify(state.cases)+Object.keys(localStorage).sort()),before=await saved();
// starts with everything showing, in blue
assert.deepEqual(await heads(),ALL);assert.equal(await link(),'Columns');const blue=await color();assert.equal(blue,await p.$eval('#selectBtn',e=>getComputedStyle(e).color));await shot('1-none-hidden');
await p.click('#flt-columns');assert.deepEqual(await p.locator('#menu-columns label').allTextContents(),ALL.slice(2),'case number and diagnosis are not offered');assert(await p.isDisabled('#menu-columns .link'));
// hiding is immediate, the list stays open, the link turns red
await tick('Molecular');await tick('Comments');assert(await isOpen());assert.equal(await link(),'Columns (2 hidden)');assert.deepEqual(await heads(),ALL.filter(l=>!['Molecular','Comments'].includes(l)));assert.equal(await p.locator('tbody tr').first().locator('td').count(),7);
assert.equal(await color(),'rgb(163, 32, 60)');await shot('2-list-open');
// a click on a row only closes the list
await p.locator('tbody tr').first().locator('td.diagnosis').click();assert(!await isOpen());assert(!await p.evaluate(()=>dlg.open));await shot('3-two-hidden');
// search, filters, the case screen and CSV still have everything
await p.fill('#q','EGFR L858R');assert.equal(await p.textContent('#count'),'1 of 8 cases');await shot('4-filtered');
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#csvBtn')]);const csv=fs.readFileSync(await d.path(),'utf8');assert(csv.includes('Molecular')&&csv.includes('Comments')&&csv.includes('EGFR L858R'));
await p.locator('td.diagnosis div').first().click();assert((await p.textContent('#dlg')).includes('EGFR L858R'));await p.keyboard.press('Escape');await p.click('#clear');
await setFilter(p,'molecular','KRAS G12C');assert.equal(await p.textContent('#count'),'1 of 8 cases');await p.click('#clear');
// selecting still works
await p.click('#selectBtn');await p.locator('tbody tr').nth(1).click();assert.equal(await p.textContent('#pickCount'),'1 selected');await p.click('#flt-columns');await tick('Organ');assert.equal(await p.textContent('#pickCount'),'1 selected');assert.equal(await p.locator('tr.picked').count(),1);await tick('Organ');await p.keyboard.press('Escape');await p.click('#pickBar >> text=Done');
// other view: no link, and the choice is still there on return
await p.click('nav [data-view=browse]');assert(!await p.isVisible('#flt-columns'));await p.click('nav [data-view=table]');assert.equal(await link(),'Columns (2 hidden)');
// hiding the sorted column goes back to newest first; hiding another leaves the order alone
const order=()=>p.$$eval('tbody tr',r=>r.map(t=>t.dataset.id)),newest=await order();
await p.click('#sort-site');const bySite=await order();assert.notDeepEqual(bySite,newest);await p.click('#flt-columns');await tick('Specimen type');assert.deepEqual(await order(),bySite);await tick('Organ');assert.deepEqual(await order(),newest);
// all seven
for(const l of ['Recut location','Organ system','Stains and IHC'])await tick(l);assert.equal(await link(),'Columns (7 hidden)');assert.deepEqual(await heads(),ALL.slice(0,2));await p.keyboard.press('Escape');await shot('5-all-hidden');
// keyboard, then Show all
await p.focus('#flt-columns');await p.keyboard.press('Enter');assert(await isOpen());await p.keyboard.press('Tab');await p.keyboard.press('ArrowDown');await p.keyboard.press('Space');assert.equal(await link(),'Columns (6 hidden)');assert((await heads()).includes('Organ'));
await p.click('#menu-columns .link');assert.equal(await link(),'Columns');assert.deepEqual(await heads(),ALL);assert.equal(await color(),blue);assert(await isOpen());await p.keyboard.press('Escape');assert(!await isOpen());assert.equal(await p.evaluate(()=>document.activeElement.id),'flt-columns');
// nothing is saved, so everything is back after a refresh and in a new tab
await p.click('#flt-columns');await tick('Comments');await p.keyboard.press('Escape');assert.equal(await saved(),before,'cases and storage untouched');
const p2=await x.newPage();await p2.goto(APP);await p2.waitForSelector('html[data-ready]',{state:'attached'});assert.deepEqual(await heads(p2),ALL);await p2.close();
await p.reload();assert.deepEqual(await heads(),ALL);assert.equal(await link(),'Columns');
// fits on screen at every width, with a filter on and columns hidden; titles stay put
await p.click('#flt-columns');await tick('Molecular');await tick('Comments');await p.keyboard.press('Escape');await p.fill('#q','a');
for(const w of [1280,768,390,360]){await p.setViewportSize({width:w,height:640});await p.click('#flt-columns');const r=await p.evaluate(()=>{const r=document.querySelector('#menu-columns').getBoundingClientRect();return [r.left,r.right,document.documentElement.clientWidth,document.documentElement.scrollWidth]});assert(r[0]>=0&&r[1]<=r[2]&&r[3]<=r[2],w+': '+r);await shot('w'+w);await p.keyboard.press('Escape')}
await p.setViewportSize({width:1280,height:400});await p.evaluate(()=>scrollTo(0,250));await p.waitForTimeout(100);const g=await p.evaluate(()=>document.querySelector('thead th').getBoundingClientRect().top-document.querySelector('#stick').getBoundingClientRect().bottom);assert(Math.abs(g)<2,'titles '+g);await p.evaluate(()=>scrollTo(0,0));await p.setViewportSize({width:1280,height:640});
await p.click('#themeBtn');assert.equal(await color(),'rgb(255, 155, 171)');await shot('6-dark-filtered');await p.click('#clear');await shot('7-dark');
// view-only copies have it too, and start with everything showing
const copy=await p.evaluate(()=>SHELL.replace(/(<script type="application\/json" id="embedded">)null/,(m,a)=>a+JSON.stringify({made:new Date().toISOString(),cases:state.cases}).replace(/</g,'\\u003c')));
const f=OUT+'/columns-view-only.html';fs.writeFileSync(f,copy);const v=await x.newPage();v.on('pageerror',e=>errs.push(e.message));await v.goto('file://'+f);await v.waitForSelector('html[data-ready]',{state:'attached'});assert(await v.evaluate(()=>!!viewer));assert.deepEqual(await heads(v),ALL);await v.click('#flt-columns');await v.locator('#menu-columns label').last().click();assert.deepEqual(await heads(v),ALL.slice(0,8));fs.unlinkSync(f);
assert.deepEqual(errs,[]);console.log('COLUMNS PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)});

// By diagnosis starts with every heading collapsed each time its tab is clicked, whatever was open before.
const {APP,OUT,chromium,setFilter}=require('./lib.js'),assert=require('assert'),shots=!!process.env.SHOTS;
(async()=>{const b=await chromium.launch(),x=await b.newContext({viewport:{width:1280,height:800},deviceScaleFactor:shots?2:1}),p=await x.newPage();p.setDefaultTimeout(5000);
const errs=[];p.on('pageerror',e=>errs.push(e.message));
const tab=v=>p.click(`nav [data-view=${v}]`),dx=()=>p.locator('.dx').count(),heads=()=>p.locator('.organ h2 button').count();
const shut=async why=>{assert(await heads()>0,why);assert.equal(await dx(),0,why);assert.equal(await p.textContent('#foldAll'),'Expand all',why)};
await p.goto(APP);await p.evaluate(()=>savePref('caseIndex.collapsed','["thoracic"]')); // left behind by an earlier version
await p.click('text=Load sample cases');await tab('browse');await shut('first visit');
if(shots){await p.evaluate(()=>{document.querySelector('#toast').hidden=true;document.activeElement.blur()});for(const m of ['light','dark']){await p.screenshot({path:OUT+`/collapsed-${m}.png`});await p.click('#themeBtn')}}
// one open, then away and back; everything open, then the same tab again
await p.click('#organ-0');assert(await dx()>0);await tab('table');await tab('browse');await shut('back from the table');
await p.click('#foldAll');assert(await dx()>0);await tab('browse');await shut('clicking the tab again');
// opening a case and closing it is not a tab click, so headings stay as they were
await p.click('#organ-0');const n=await dx();await p.click('.organ .slide >> nth=0');await p.keyboard.press('Escape');assert.equal(await dx(),n);
// a new organ system does not come up open
await p.evaluate(()=>commit(s=>s.cases.push({...s.cases[0],id:newId(),caseNumber:'MADE-UP-1',organSystem:'Ophthalmic'})));await tab('table');await tab('browse');await shut('new organ system');
// searching here opens the matches; coming back with the search or filter still on is collapsed
await p.fill('#q','squamous');await p.waitForSelector('.dx');await tab('table');await tab('browse');await shut('with a search');
await p.click('#organ-0');assert(await dx()>0,'can still be opened');await p.click('#clear');await shut('search cleared');
await tab('table');await setFilter(p,'organSystem','Thoracic');await tab('browse');await shut('with a filter');
await p.reload();await tab('browse');await shut('after a refresh');
assert.deepEqual(errs,[]);console.log('COLLAPSED PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)});

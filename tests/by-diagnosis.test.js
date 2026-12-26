const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium}=require('./lib.js'),assert=require('assert');const U=APP,shots=!!process.env.SHOTS;(async()=>{const b=await chromium.launch();const x=await b.newContext({viewport:{width:1280,height:800},deviceScaleFactor:2});x.setDefaultTimeout(5000);const p=await x.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(U);await p.click('text=Load sample cases');await p.waitForTimeout(100);
await p.evaluate(()=>commit(s=>{s.cases[0].site='Right upper lobe';s.cases[1].site='Left lower lobe';const a=s.cases[0],mk=(n,site)=>s.cases.push({...a,id:newId(),caseNumber:n,site});mk('SAMPLE-09','Left lower lobe');mk('SAMPLE-10','right upper lobe');mk('SAMPLE-11','')}));
await p.click('nav [data-view=browse]');await p.click('#foldAll');await p.evaluate(()=>{document.querySelector('#toast').hidden=true;document.activeElement.blur()});
const row=p.locator('.dx',{hasText:'Adenocarcinoma, acinar'}).first();const t=await row.locator('.site').allTextContents();assert.deepEqual(t.map(s=>s.toLowerCase()),['left lower lobe','right upper lobe','no organ listed']);
assert.equal(await row.locator('.labels').nth(1).locator('.slide').count(),2);
assert.equal(await p.locator('.slide').count(),11);
if(shots)await p.screenshot({path:OUT+'/browse-organ.png'});
await row.locator('.slide').first().click();assert(await p.isVisible('dialog.case'));await p.keyboard.press('Escape');
await p.setViewportSize({width:390,height:780});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
assert.deepEqual(errs,[]);console.log('ORGAN PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})

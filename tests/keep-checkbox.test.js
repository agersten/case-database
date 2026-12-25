const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium}=require('./lib.js'),assert=require('assert');const U=APP;(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.click('nav [data-view=add]');
const box=p.getByLabel('Keep organ system and specimen type for the next case'),os=p.locator('#add').getByLabel('Organ system',{exact:false}).first(),sp=p.locator('#add').getByLabel('Specimen type').first();
const add=async n=>{await p.locator('#add').getByLabel('Case number').first().fill(n);await p.locator('#add').getByLabel('Diagnosis').first().fill('Nevus');await os.fill('Skin');await sp.fill('Biopsy');await p.click('#add >> text=Save case');await p.waitForFunction(k=>state.cases.length===k,+n.slice(1))};
assert.equal(await box.isChecked(),false);await add('K1');assert.deepEqual([await os.inputValue(),await sp.inputValue()],['','']);
await box.check();await add('K2');assert.deepEqual([await os.inputValue(),await sp.inputValue()],['Skin','Biopsy']);assert.equal(await box.isChecked(),true);
await box.uncheck();await add('K3');assert.equal(await os.inputValue(),'');await p.waitForTimeout(100);await p.reload();await p.click('nav [data-view=add]');assert.equal(await box.isChecked(),false);assert(await p.evaluate(()=>state.cases.every(c=>c.organSystem==='Skin'&&c.specimen==='Biopsy')));
assert.deepEqual(errs,[]);console.log('KEEP PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})

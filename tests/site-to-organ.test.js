const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
// files made by the previous version (column called "Site") still import; saved cases show under Organ
const {chromium,wipe}=require('./lib.js'),assert=require('assert'),fs=require('fs');(async()=>{const b=await chromium.launch();const x=await b.newContext({acceptDownloads:true});x.setDefaultTimeout(5000);const p=await x.newPage();
await p.goto('file://'+FIX+'/old-site-column.html');await p.click('text=Load sample cases');await p.click('#dataBtn');const dl=async(s,f)=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click(s)]);await d.saveAs(OUT+'/'+f)};
await dl('text=Save CSV','oldv.csv');await dl('dialog >> text=Save backup file','oldv.json');assert.match(fs.readFileSync(OUT+'/oldv.csv','utf8').split('\n')[0],/,Site,/);
const N=APP;await p.waitForTimeout(150);await p.goto(N);
const sites=()=>p.evaluate(()=>state.cases.map(c=>c.site).sort());const want=await sites();assert.equal(want.length,8);assert(want.includes('Duodenum'));assert.deepEqual((await p.locator('th button').allTextContents()).slice(2,4),['Organ system','Organ']);assert((await p.locator('td.site').allTextContents()).includes('Duodenum'));
for(const f of ['oldv.csv','oldv.json']){await p.evaluate(wipe);await p.reload();await p.click('#dataBtn');await p.setInputFiles('input[type=file]',OUT+'/'+f);await p.waitForSelector('#toast:has-text("8 added")');assert(!/not imported/.test(await p.textContent('#toast')));assert.deepEqual(await sites(),want,f)}
await dl('text=Save CSV','newv.csv');assert.match(fs.readFileSync(OUT+'/newv.csv','utf8').split('\n')[0],/Organ system,Organ,Specimen/);await p.evaluate(wipe);await p.reload();await p.click('#dataBtn');await p.setInputFiles('input[type=file]',OUT+'/newv.csv');await p.waitForSelector('#toast:has-text("8 added")');assert.deepEqual(await sites(),want);
console.log('RENAME PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})

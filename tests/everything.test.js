const {APP,APPFILE,PREV,OUT,FIX}=require('./lib.js');
const {chromium}=require('./lib.js'),fs=require('fs'),assert=require('assert');const S=OUT;
(async()=>{const b=await chromium.launch();const x=await b.newContext({viewport:{width:1280,height:850},acceptDownloads:true});
const errs=[];x.setDefaultTimeout(5000);const p=await x.newPage();const watch=q=>{q.on('pageerror',e=>errs.push(e.message));q.on('console',m=>m.type()=='error'&&errs.push(m.text()))};watch(p);
const U=APP;await p.goto(U);
const T=()=>p.textContent('#toast');const nav=v=>p.click(`nav [data-view=${v}]`);
const fill=(l,v)=>p.locator('#add').getByLabel(l).first().fill(v);
// add
await p.click('#saveBtn');assert.match(await T(),/no cases to back up/);
await nav('add');await p.click('#add .primary');assert.match(await p.textContent('#add'),/Enter a case number/);
await fill('Case number','S26-1');await fill('Diagnosis','Chordoma <b>x</b></script>');await fill('Organ system','bone and soft tissue');
await fill('Stains and IHC','Brachyury+');await p.keyboard.press(',');await p.keyboard.type('S100+');
await p.locator('#add').getByLabel('for the next case').check();await fill('Comments','line1\n"quoted", $& ok');await p.keyboard.press('Control+Enter');
assert.match(await T(),/Saved S26-1/);
assert.equal(await p.locator('#add').getByLabel('Organ system').first().inputValue(),'bone and soft tissue');
assert.equal(await p.evaluate(()=>document.activeElement.id.endsWith('caseNumber')),true);
await fill('Case number','s26-1');assert.match(await p.textContent('#add'),/Already in the database/);
await fill('Case number','S26-2');await fill('Diagnosis','CHORDOMA <b>x</b></script>');await p.keyboard.press('Enter');
await p.screenshot({path:S+'/add.png'});
await p.reload();assert.equal(await p.textContent('#count'),'2 cases');
await nav('browse');assert.equal(await p.locator('.dx').count(),0);await p.click('#foldAll');assert.equal(await p.locator('.dx').count(),1);assert.match(await p.textContent('.organ h2'),/Bone and soft tissue/);
// samples, search, filter, sort
await p.click('#dataBtn');await p.screenshot({path:S+'/data.png'});await p.click('text=Load sample cases');await p.locator('dialog').getByText('Close').click();
await p.screenshot({path:S+'/browse.png'});await nav('table');
await p.fill('#q','braf thyroid');assert.equal(await p.textContent('#count'),'1 of 10 cases');await p.fill('#q','p40\u2212');assert.equal(await p.textContent('#count'),'2 of 10 cases');
await p.click('#clear');await require('./lib.js').setFilter(p,'molecular','BRAF V600E');assert.equal(await p.textContent('#count'),'2 of 10 cases');await p.click('#clear');
assert.equal(await p.locator('th button').count(),9);assert.match(await p.textContent('tbody tr'),/S26-2|SAMPLE-01/);await require('./lib.js').setFilter(p,'site','Stomach');assert.equal(await p.textContent('#count'),'1 of 10 cases');await require('./lib.js').setFilter(p,'organSystem','Skin');assert.equal(await p.textContent('#count'),'0 of 10 cases');await p.click('#clear');assert.equal(await p.textContent('#count'),'10 cases');await p.click('#sort-diagnosis');assert.match(await p.textContent('tbody tr'),/Adeno/);await p.click('#sort-molecular');assert.match(await p.textContent('tbody tr'),/BRAF/);await p.click('#sort-molecular');assert.match(await p.textContent('tbody tr'),/KRAS/);
await p.screenshot({path:S+'/table.png'});
// edit, delete, undo
await x.grantPermissions(['clipboard-read','clipboard-write']);const clip=()=>p.evaluate(()=>navigator.clipboard.readText());
const row=p.locator('tr',{hasText:'S26-2'});await row.locator('.slide').click();assert(await p.isVisible('#dlg'));await p.keyboard.press('Escape');
const th=()=>p.evaluate(()=>document.documentElement.dataset.theme);assert.equal(await th(),'light');await p.click('#themeBtn');assert.equal(await th(),'dark');await p.reload();assert.equal(await th(),'dark');assert.equal(await p.getAttribute('#themeBtn','aria-label'),'Light mode');await p.click('#themeBtn');assert.equal(await th(),'light');
await p.locator('tr',{hasText:'SAMPLE-05'}).locator('.copy').click();assert.equal(await clip(),'SAMPLE-05');assert.match(await T(),/Copied SAMPLE-05/);assert(!await p.isVisible('#dlg'));
await p.evaluate(()=>{navigator.clipboard.writeText=()=>Promise.reject()});await row.locator('.copy').click();await p.waitForSelector('#toast:has-text("Copied S26-2")');assert.equal(await clip(),'S26-2');
await nav('browse');const dx=()=>p.locator('.dx').count();assert.equal(await dx(),0);await p.click('#foldAll');const full=await dx();
await p.click('.organ h2 button:has-text("Thoracic")');assert.equal(await dx(),full-2);
await p.fill('#q','squamous');assert.equal(await dx(),1);await p.click('.organ h2 button');assert.equal(await dx(),0);await p.fill('#q','');assert.equal(await dx(),full-2);
await p.click('#foldAll');assert.equal(await dx(),0);assert.equal(await p.textContent('#foldAll'),'Expand all');await p.click('#foldAll');assert.equal(await dx(),full);
await p.locator('.organ h2 button').first().focus();await p.keyboard.press('Enter');assert.equal(await dx(),full-1);await p.keyboard.press('Enter');assert.equal(await dx(),full);
await p.screenshot({path:S+'/browse.png'});await p.click('.slide:text-is("S26-1")');assert(await p.isVisible('#dlg'));await p.locator('dialog .copy').click();await p.waitForSelector('dialog #toast:has-text("Copied S26-1")');await p.keyboard.press('Escape');await nav('table');
await row.locator('td.diagnosis div').focus();await p.keyboard.press('Enter');assert(await p.isVisible('#dlg'));await p.keyboard.press('Escape');
await row.locator('td.site').click();await p.click('dialog >> text=Edit');await p.locator('dialog').getByLabel('Organ',{exact:true}).fill('Clivus');await p.click('text=Save changes');assert.match(await p.textContent('dialog'),/Clivus/);await p.screenshot({path:S+'/case.png'});
await p.click('dialog >> text=Delete');assert.equal(await p.textContent('#count'),'9 cases');await p.click('text=Undo');assert.equal(await p.textContent('#count'),'10 cases');
// files
const dl=async(sel,name)=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);await d.saveAs(S+'/'+name)};
await dl('#saveBtn','quick.json');assert.match(await p.textContent('#backupNote'),/Backed up/);assert.match(await T(),/Backup file sent/);await p.click('#dataBtn');await dl('dialog >> text=Save backup file','b.json');assert.deepEqual(JSON.parse(fs.readFileSync(S+'/quick.json')).cases,JSON.parse(fs.readFileSync(S+'/b.json')).cases);await dl('text=Save CSV','c.csv');await dl('text=Save view-only copy','v1.html');
await p.uncheck('#inc-caseNumber');await p.uncheck('#inc-comments');await dl('button:has-text("Save view-only copy")','v2.html');
assert.match(await p.textContent('#backupNote'),/Backed up/);
const v2=fs.readFileSync(S+'/v2.html','utf8').match(/id="embedded">(.*?)<\/script>/s)[1];assert(!/S26-|SAMPLE-|quoted/.test(v2));
// view-only copy
const v=await x.newPage();watch(v);await v.goto('file://'+S+'/v1.html');assert.equal(await v.textContent('#count'),'10 cases');assert.equal(await v.locator('nav button').count(),2);assert.equal(await v.locator('#saveBtn').count(),0);
await v.fill('#q','quoted');await v.click('td.diagnosis');assert.match(await v.textContent('dialog'),/"quoted", \$& ok/);assert(!/Edit|Delete/.test(await v.textContent('dialog')));
assert.equal(await v.locator('dialog h2 b').count(),0);await v.goto('file://'+S+'/v2.html');assert.match(await v.textContent('tbody'),/Example 10/);
// round trips
const orig=JSON.parse(fs.readFileSync(S+'/b.json')).cases;
for(const f of ['b.json','c.csv']){await p.evaluate(require('./lib.js').wipe);await p.reload();await p.click('#dataBtn');await p.setInputFiles('input[type=file]',S+'/'+f);await p.waitForSelector('#toast:has-text("10 added")');
 const now=await p.evaluate(()=>JSON.parse(localStorage['caseIndex.v1']).cases);const k=c=>['caseNumber','diagnosis','organSystem','site','specimen','stains','molecular','comments','added'].map(z=>c[z]);assert.deepEqual(now.map(k),orig.map(k),f);
 await p.setInputFiles('input[type=file]',S+'/'+f);await p.waitForSelector('#toast:has-text("10 already here")');}
fs.writeFileSync(S+'/bad.csv','Case number,Diagnosis,Age\nX1,Foo,3\n,Bar,4\n');await p.setInputFiles('input[type=file]',S+'/bad.csv');await p.waitForSelector('#toast:has-text("1 skipped")');console.log(await T());
// new category keeps data
const s2=fs.readFileSync(APPFILE,'utf8').replace("  {key:'comments'","  {key:'rating', label:'Rating', type:'text', filter:true},\n  {key:'comments'");fs.writeFileSync(S+'/new.html',s2);
const n=await x.newPage();watch(n);await n.goto('file://'+S+'/new.html');assert.equal(await n.textContent('#count'),'11 cases');assert(await n.locator('#flt-rating').count());
// corrupt storage isn't overwritten; mobile, dark
await n.setViewportSize({width:390,height:800});await n.emulateMedia({colorScheme:'dark'});await n.click('nav [data-view=browse]');await n.screenshot({path:S+'/mobile.png'});assert(await n.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await n.close();await p.evaluate(require('./lib.js').wipe);await p.evaluate(()=>localStorage['caseIndex.v1']='{oops');await p.waitForTimeout(500);await p.reload();assert(await p.isVisible('#problem'));await nav('add');await fill('Case number','Z');await fill('Diagnosis','Z');await p.click('#add .primary');assert.equal(await p.evaluate(()=>localStorage['caseIndex.v1']),'{oops');
assert.deepEqual(errs,[]);console.log('ALL PASS');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
